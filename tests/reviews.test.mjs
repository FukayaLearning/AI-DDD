import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkReviews,
  consolidateReviewFindings,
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

console.log("PASS: durable review feedback record tests");
