import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkDocsLinks } from "../src/docs-links.js";
import {
  checkReviews,
  consolidateReviewFindings,
  generateReviewGuide,
  getReviewDir,
  recordReviewFinding,
  setPerspectiveProgress,
  updateFindingResolution,
  VALID_PERSPECTIVE_STATUSES,
  VALID_REVIEW_SCOPES,
  VALID_REVIEW_STATUSES,
} from "../src/reviews.js";
import { verifyProject } from "../src/verifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function makeTmp(prefix = "ai-ddd-reviews-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function initGit(dir) {
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "README.md"), "# Demo\n");
  execFileSync("git", ["add", "README.md"], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "initial"], { cwd: dir });
  return execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

// 1. Exported constants & scopes
assert.deepEqual(VALID_REVIEW_STATUSES, ["open", "in_progress", "closed"]);
assert.deepEqual(VALID_PERSPECTIVE_STATUSES, ["pending", "in_progress", "completed"]);
assert.deepEqual(VALID_REVIEW_SCOPES, ["change", "persistent"]);

// 2. Dual scopes, 1-finding-1-file isolation, perspective gate, consolidation, and deleteGithubCommentIds
{
  const dir = makeTmp();
  try {
    const validSha = initGit(dir);
    assert.ok(getReviewDir(dir, "demo", "change").endsWith(path.join("openspec", "changes", "demo", "evidence", "reviews")));
    assert.ok(getReviewDir(dir, "demo", "persistent").endsWith(path.join("docs", "reviews", "demo")));

    // Reject path traversal
    assert.throws(
      () => recordReviewFinding({ targetDir: dir, change: "demo", commentId: "../escape", content: "bad" }),
      /Invalid commentId/
    );

    // Record concurrent findings into separate files (change scope)
    const f1 = recordReviewFinding({
      targetDir: dir,
      change: "demo",
      scope: "change",
      commentId: "101",
      githubCommentId: "gh-101",
      perspective: "security",
      groupKey: "input-validation",
      reviewer: "agent-sec",
      source: "github-pr",
      content: "Validate input length",
    });
    const f2 = recordReviewFinding({
      targetDir: dir,
      change: "demo",
      scope: "change",
      commentId: "102",
      githubCommentId: "gh-102",
      perspective: "spec",
      groupKey: "input-validation",
      reviewer: "agent-spec",
      source: "github-pr",
      content: "Document max length in scenario",
    });
    assert.notEqual(f1.findingPath, f2.findingPath);
    assert.ok(fs.existsSync(f1.findingPath));
    assert.ok(fs.existsSync(f2.findingPath));

    setPerspectiveProgress({ targetDir: dir, change: "demo", scope: "change", perspective: "security", status: "completed" });
    setPerspectiveProgress({ targetDir: dir, change: "demo", scope: "change", perspective: "spec", status: "in_progress" });

    assert.throws(
      () => consolidateReviewFindings({ targetDir: dir, change: "demo", scope: "change" }),
      /incomplete/
    );

    // checkReviews flags incomplete perspective and unconsolidated findings
    const preCheck = checkReviews({ targetDir: dir });
    assert.equal(preCheck.ok, false);
    assert.ok(preCheck.errors.some((e) => e.includes("[Incomplete Review Perspective]")));
    assert.ok(preCheck.errors.some((e) => e.includes("[Unconsolidated Review Findings]")));

    setPerspectiveProgress({ targetDir: dir, change: "demo", scope: "change", perspective: "spec", status: "completed" });
    const cons = consolidateReviewFindings({ targetDir: dir, change: "demo", scope: "change" });
    assert.equal(cons.consolidation.records.length, 1);
    assert.equal(cons.consolidation.records[0].id, "RV-demo-001");
    assert.deepEqual(cons.consolidation.deleteGithubCommentIds, ["gh-101", "gh-102"]);
    assert.ok(fs.existsSync(cons.feedbackPath));

    // Open item fails checkReviews
    const openCheck = checkReviews({ targetDir: dir });
    assert.equal(openCheck.ok, false);
    assert.ok(openCheck.errors.some((e) => e.includes("[Open Review Feedback]")));

    // Closed item with nonexistent commit fails
    updateFindingResolution({
      targetDir: dir,
      change: "demo",
      scope: "change",
      reviewId: "RV-demo-001",
      status: "closed",
      addressedBy: "deadbeefdeadbeef",
      closedBy: "PR#99",
    });
    const badShaCheck = checkReviews({ targetDir: dir });
    assert.equal(badShaCheck.ok, false);
    assert.ok(badShaCheck.errors.some((e) => e.includes("[Invalid Addressing Commit]")));

    // Closed item with valid commit passes
    updateFindingResolution({
      targetDir: dir,
      change: "demo",
      scope: "change",
      reviewId: "RV-demo-001",
      status: "closed",
      addressedBy: validSha,
      closedBy: "PR#99",
    });
    const okCheck = checkReviews({ targetDir: dir });
    assert.equal(okCheck.ok, true, JSON.stringify(okCheck.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. guide.md-only directory is skipped by checkReviews
{
  const dir = makeTmp();
  try {
    const guideDir = path.join(dir, "docs", "reviews", "alpha");
    fs.mkdirSync(guideDir, { recursive: true });
    fs.writeFileSync(path.join(guideDir, "guide.md"), "# Human Review Guide\n");
    const report = checkReviews({ targetDir: dir });
    assert.equal(report.ok, true);
    assert.equal(report.skipped, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. CLI end-to-end (persistent scope) and verifier integration (docs profile)
{
  const dir = makeTmp();
  try {
    const sha = initGit(dir);
    fs.writeFileSync(
      path.join(dir, "ai-ddd.config.json"),
      JSON.stringify({ schemaVersion: 2, locale: { base: "en", supported: [] }, verification: { profile: "docs", docs: [] } })
    );
    assert.equal(
      runCli(["review", "finding", "--target", dir, "--change", "beta", "--scope", "persistent", "--comment-id", "201", "--github-comment-id", "555", "--perspective", "ddd", "--reviewer", "human", "--content", "Check invariant"]).status,
      0
    );
    assert.equal(
      runCli(["review", "perspective", "--target", dir, "--change", "beta", "--scope", "persistent", "--perspective", "ddd", "--status", "completed"]).status,
      0
    );
    assert.equal(
      runCli(["review", "consolidate", "--target", dir, "--change", "beta", "--scope", "persistent"]).status,
      0
    );
    // Verifier fails while RV-beta-001 is open
    const vFail = verifyProject(dir, { profile: "docs" });
    assert.equal(vFail.ok, false);
    assert.ok(vFail.errors.some((e) => e.includes("RV-beta-001")));

    assert.equal(
      runCli(["review", "resolve", "--target", dir, "--change", "beta", "--scope", "persistent", "--review-id", "RV-beta-001", "--status", "closed", "--addressed-by", sha, "--closed-by", "PR#12"]).status,
      0
    );
    const vPass = verifyProject(dir, { profile: "docs" });
    assert.equal(vPass.ok, true, JSON.stringify(vPass.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. generateReviewGuide works for active & archived changes with zero broken links and CI/human split
{
  const dir = makeTmp();
  try {
    // Active change (without evidence/index.md yet)
    const activeDir = path.join(dir, "openspec", "changes", "sample-active");
    fs.mkdirSync(path.join(activeDir, "specs", "orders"), { recursive: true });
    fs.writeFileSync(path.join(activeDir, "proposal.md"), "# Proposal\n\nIssue: ISS-0018-FEATURE\n");
    fs.writeFileSync(path.join(activeDir, "design.md"), "# Design\n");
    fs.writeFileSync(
      path.join(activeDir, "specs", "orders", "spec.md"),
      "## ADDED Requirements\n\n### Requirement: REQ-ORD-001 Place order\nSHALL place order.\n\n#### Scenario: SCN-ORD-001-01 Valid\n- **THEN** placed\n"
    );
    fs.mkdirSync(path.join(dir, "docs", "traceability"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "docs", "traceability", "matrix.md"),
      "| REQ-ORD-001 | src/orders.js | tests/orders.test.mjs |\n"
    );

    const helpRes = runCli(["review", "--help"]);
    assert.equal(helpRes.status, 0);
    assert.match(helpRes.stdout, /ai-ddd review guide/);

    const cliWrite = runCli(["review", "--write", "--change", "sample-active", "--target", dir, "--json"]);
    assert.equal(cliWrite.status, 0, cliWrite.stderr);
    const guideData = JSON.parse(cliWrite.stdout);
    assert.equal(guideData.issueId, "ISS-0018-FEATURE");
    assert.equal(guideData.archived, false);
    assert.ok(fs.existsSync(guideData.guidePath));
    assert.ok(guideData.markdown.includes("### CI-Delegated Mechanical Checks"));
    assert.ok(guideData.markdown.includes("### Human-Focused Review Checklist"));
    assert.ok(guideData.markdown.includes("REQ-ORD-001"));
    assert.ok(guideData.markdown.includes("src/orders.js"));
    assert.equal(checkDocsLinks(dir).ok, true, JSON.stringify(checkDocsLinks(dir).errors));

    // Archived change with evidence/index.md
    const archDir = path.join(dir, "openspec", "changes", "archive", "2027-01-02-old-change");
    fs.mkdirSync(path.join(archDir, "specs", "billing"), { recursive: true });
    fs.mkdirSync(path.join(archDir, "evidence"), { recursive: true });
    fs.writeFileSync(path.join(archDir, "proposal.md"), "# Proposal\n\nIssue: ISS-0001-FEATURE\n");
    fs.writeFileSync(path.join(archDir, "evidence", "index.md"), "# Index\n");
    fs.writeFileSync(path.join(archDir, "specs", "billing", "spec.md"), "### Requirement: Bill\nSHALL bill.\n");

    const archRes = runCli(["review", "guide", "--change", "old-change", "--target", dir, "--json"]);
    assert.equal(archRes.status, 0, archRes.stderr);
    const archGuide = JSON.parse(archRes.stdout);
    assert.equal(archGuide.archived, true);
    assert.equal(archGuide.hasEvidenceIndex, true);
    assert.ok(archGuide.markdown.includes("[evidence/index.md]"));
    assert.equal(checkDocsLinks(dir).ok, true, JSON.stringify(checkDocsLinks(dir).errors));
    assert.equal(checkReviews({ targetDir: dir }).skipped, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. .github/pull_request_template.md carries required review guide metadata
{
  const tpl = fs.readFileSync(path.join(ROOT, ".github", "pull_request_template.md"), "utf8");
  for (const token of [
    "Issue:",
    "Change:",
    "Base Branch:",
    "Mode:",
    "Review-Unit:",
    "docs/reviews/<change>/guide.md",
    "evidence/index.md",
    "## Recommended Reading Order",
    "## Human-Focused Review Checklist",
  ]) {
    assert.ok(tpl.includes(token), `Missing '${token}' in .github/pull_request_template.md`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, ".github", "PULL_REQUEST_TEMPLATE.md")), false);
}

console.log("PASS: durable review feedback record tests");
