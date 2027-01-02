import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  analyzePrScope,
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_LINES,
  evaluatePrScope,
  extractBatchMetadataFromPrBody,
  extractChangesFromPaths,
  extractExceptionReasonFromPrBody,
  matchesBranchPattern,
  parseNumstat,
} from "../src/pr-scope.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function runGit(cwd, args) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function initTempGitRepo(setupBase, setupBranch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-pr-scope-"));
  runGit(dir, ["-c", "init.defaultBranch=master", "init"]);
  runGit(dir, ["config", "user.name", "Test User"]);
  runGit(dir, ["config", "user.email", "test@example.com"]);
  setupBase(dir);
  runGit(dir, ["add", "-A"]);
  runGit(dir, ["commit", "-m", "base"]);
  runGit(dir, ["checkout", "-b", "feat/test"]);
  setupBranch(dir);
  runGit(dir, ["add", "-A"]);
  runGit(dir, ["commit", "-m", "feature"]);
  return dir;
}

function writeFile(dir, rel, content) {
  const abs = path.join(dir, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, "utf8");
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
}

// 1. Extracts distinct active and archived changes
{
  const changes = extractChangesFromPaths([
    "src/foo.js",
    "openspec/changes/alpha/proposal.md",
    "openspec/changes/alpha/tasks.md",
    "openspec/changes/archive/2026-12-01-beta/proposal.md",
  ]);
  assert.deepEqual(changes, ["alpha", "archive/2026-12-01-beta"]);
}

// 2. Parses git diff --numstat output and skips binary '-' counts
{
  const stats = parseNumstat("10\t2\tsrc/a.js\n-\t-\tassets/logo.png\n5\t3\tsrc/b.js\n");
  assert.equal(stats.files, 3);
  assert.equal(stats.addedLines, 15);
  assert.equal(stats.deletedLines, 5);
  assert.equal(stats.totalLines, 20);
}

// 3. Rejects multiple changes without exception label + reason
{
  const res = evaluatePrScope({
    files: 4,
    addedLines: 40,
    deletedLines: 10,
    changes: ["alpha", "beta"],
  });
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("[Multiple Changes]")));

  // Label alone without reason still fails
  const noReason = evaluatePrScope({
    changes: ["alpha", "beta"],
    allowMultiple: true,
    exceptionReason: "   ",
  });
  assert.equal(noReason.ok, false);

  // Label + reason passes with warning
  const allowed = evaluatePrScope({
    changes: ["alpha", "beta"],
    allowMultiple: true,
    exceptionReason: "Coupled migration",
  });
  assert.equal(allowed.ok, true);
  assert.ok(allowed.warnings.some((w) => w.includes("[Multiple Changes Exception]")));
}

// 4. Warns when file or line count exceeds default thresholds (50 / 2000)
{
  assert.equal(DEFAULT_MAX_FILES, 50);
  assert.equal(DEFAULT_MAX_LINES, 2000);
  const res = evaluatePrScope({
    files: 51,
    addedLines: 1500,
    deletedLines: 600,
    changes: ["alpha"],
  });
  assert.equal(res.ok, true);
  assert.equal(res.warnings.filter((w) => w.includes("[PR Size Warning]")).length, 2);
}

// 5. Parses -z NUL-delimited and newline rename numstat formats
{
  const zOutput = [
    "3\t1\tsrc/a.js",
    "-\t-\tassets/logo.png",
    "0\t0\t",
    "openspec/changes/alpha/a.md",
    "openspec/changes/beta/a.md",
    "0\t0\t",
    "docs/note.md",
    "openspec/changes/gamma/note.md",
    "2\t0\topenspec/changes/alpha/設計.md",
    "",
  ].join("\0");
  const zStats = parseNumstat(zOutput);
  assert.equal(zStats.files, 5);
  assert.equal(zStats.addedLines, 5);
  assert.equal(zStats.deletedLines, 1);
  assert.deepEqual(extractChangesFromPaths(zStats.paths), ["alpha", "beta", "gamma"]);

  const lineRenameStats = parseNumstat(
    [
      "0\t0\topenspec/changes/{alpha => beta}/a.md",
      "0\t0\tdocs/a.md => openspec/changes/gamma/a.md",
      "0\t0\topenspec/changes/{foo => archive/2026-12-28-foo}/proposal.md",
    ].join("\n")
  );
  assert.equal(lineRenameStats.files, 3);
  assert.deepEqual(extractChangesFromPaths(lineRenameStats.paths), [
    "alpha",
    "archive/2026-12-28-foo",
    "beta",
    "gamma",
  ]);
}

// 6. Normalizes single-change archive moves without hiding distinct changes
{
  assert.deepEqual(
    extractChangesFromPaths([
      "openspec/changes/foo/proposal.md",
      "openspec/changes/archive/2026-12-28-foo/proposal.md",
    ]),
    ["archive/2026-12-28-foo"]
  );
  assert.deepEqual(
    extractChangesFromPaths([
      "openspec/changes/foo/proposal.md",
      "openspec/changes/bar/proposal.md",
      "openspec/changes/archive/2026-12-28-foo/proposal.md",
    ]),
    ["archive/2026-12-28-foo", "bar"]
  );
  assert.deepEqual(
    extractChangesFromPaths([
      "openspec/changes/archive/2026-12-01-foo/proposal.md",
      "openspec/changes/archive/2026-12-28-foo/proposal.md",
    ]),
    ["archive/2026-12-01-foo", "archive/2026-12-28-foo"]
  );
}

// 7. Integration tests for analyzePrScope() on temporary Git repos
{
  // Cross-change rename: alpha -> beta
  const repo1 = initTempGitRepo(
    (dir) => writeFile(dir, "openspec/changes/alpha/a.md", "hello\n"),
    (dir) => {
      fs.mkdirSync(path.join(dir, "openspec/changes/beta"), { recursive: true });
      runGit(dir, ["mv", "openspec/changes/alpha/a.md", "openspec/changes/beta/a.md"]);
    }
  );
  try {
    const res = analyzePrScope({ targetDir: repo1, base: "master" });
    assert.equal(res.ok, false);
    assert.equal(res.files, 1);
    assert.deepEqual(res.changes, ["alpha", "beta"]);
    assert.ok(res.errors.some((e) => e.includes("[Multiple Changes]")));
  } finally {
    fs.rmSync(repo1, { recursive: true, force: true });
  }

  // Outside-to-change rename alongside edits in alpha
  const repo2 = initTempGitRepo(
    (dir) => {
      writeFile(dir, "docs/note.md", "note\n");
      writeFile(dir, "openspec/changes/alpha/a.md", "v1\n");
    },
    (dir) => {
      fs.mkdirSync(path.join(dir, "openspec/changes/beta"), { recursive: true });
      runGit(dir, ["mv", "docs/note.md", "openspec/changes/beta/note.md"]);
      writeFile(dir, "openspec/changes/alpha/a.md", "v2\n");
    }
  );
  try {
    const res = analyzePrScope({ targetDir: repo2, base: "master" });
    assert.equal(res.ok, false);
    assert.deepEqual(res.changes, ["alpha", "beta"]);
  } finally {
    fs.rmSync(repo2, { recursive: true, force: true });
  }

  // Single-change archive move counts as 1 change
  const repo3 = initTempGitRepo(
    (dir) => writeFile(dir, "openspec/changes/foo/proposal.md", "# Proposal\n"),
    (dir) => {
      fs.mkdirSync(path.join(dir, "openspec/changes/archive"), { recursive: true });
      runGit(dir, [
        "mv",
        "openspec/changes/foo",
        "openspec/changes/archive/2026-12-28-foo",
      ]);
    }
  );
  try {
    const res = analyzePrScope({ targetDir: repo3, base: "master" });
    assert.equal(res.ok, true);
    assert.equal(res.files, 1);
    assert.deepEqual(res.changes, ["archive/2026-12-28-foo"]);
  } finally {
    fs.rmSync(repo3, { recursive: true, force: true });
  }

  // Non-ASCII filenames under default core.quotepath=true
  const repo4 = initTempGitRepo(
    (dir) => writeFile(dir, "README.md", "init\n"),
    (dir) => {
      writeFile(dir, "openspec/changes/alpha/設計.md", "a\n");
      writeFile(dir, "openspec/changes/beta/仕様.md", "b\n");
    }
  );
  try {
    runGit(repo4, ["config", "core.quotepath", "true"]);
    const res = analyzePrScope({ targetDir: repo4, base: "master" });
    assert.equal(res.ok, false);
    assert.deepEqual(res.changes, ["alpha", "beta"]);
  } finally {
    fs.rmSync(repo4, { recursive: true, force: true });
  }
}

// 8. Validates maxFiles and maxLines thresholds strictly
{
  for (const bad of [NaN, -1, 1.5, Infinity, "abc", ""]) {
    assert.throws(() => evaluatePrScope({ maxFiles: bad }), /Invalid maxFiles/);
    assert.throws(() => evaluatePrScope({ maxLines: bad }), /Invalid maxLines/);
  }

  for (const args of [
    ["pr-scope", "--max-files", "abc"],
    ["pr-scope", "--max-files", "-1"],
    ["pr-scope", "--max-files", ""],
    ["pr-scope", "--max-lines", "xyz"],
    ["pr-scope", "--max-lines", "1.5"],
  ]) {
    const res = runCli(args);
    assert.equal(res.status, 1, `Expected exit 1 for ${args.join(" ")}`);
    assert.match(res.stderr, /Invalid max(Files|Lines)/);
  }
}

// 9. Extracts exception reason from PR bodies and rejects placeholders
{
  assert.equal(
    extractExceptionReasonFromPrBody(
      "## Summary\nRegular PR.\n\n## Exception Reason\n<!-- comment -->\nCoupled schema migration\n\n## Verification\n- ok\n"
    ),
    "Coupled schema migration"
  );
  assert.equal(
    extractExceptionReasonFromPrBody("## 例外理由\n- 分割不能なスキーマ移行\n"),
    "分割不能なスキーマ移行"
  );
  assert.equal(
    extractExceptionReasonFromPrBody("Summary\nException-Reason: Atomic rename across specs\n"),
    "Atomic rename across specs"
  );
  assert.equal(extractExceptionReasonFromPrBody("## Summary\nJust a normal PR\n"), "");
  assert.equal(
    extractExceptionReasonFromPrBody("## Exception Reason\n<!-- Leave empty -->\n"),
    ""
  );
  for (const placeholder of ["N/A", "none", "-", "なし", "該当なし", "特になし"]) {
    assert.equal(
      extractExceptionReasonFromPrBody(`## Exception Reason\n${placeholder}\n`),
      ""
    );
  }

  const repo = initTempGitRepo(
    (dir) => writeFile(dir, "README.md", "base\n"),
    (dir) => {
      writeFile(dir, "openspec/changes/alpha/a.md", "a\n");
      writeFile(dir, "openspec/changes/beta/b.md", "b\n");
    }
  );
  const bodyNoReason = path.join(repo, "body-empty.md");
  const bodyWithReason = path.join(repo, "body-valid.md");
  try {
    fs.writeFileSync(
      bodyNoReason,
      "## Summary\nTwo changes.\n\n## Exception Reason\n<!-- placeholder -->\nN/A\n",
      "utf8"
    );
    fs.writeFileSync(
      bodyWithReason,
      "## Summary\nTwo changes.\n\n## Exception Reason\nCoupled migration cannot be split\n",
      "utf8"
    );

    const failRes = runCli([
      "pr-scope",
      "--target",
      repo,
      "--base",
      "master",
      "--allow-multiple",
      "--pr-body-file",
      bodyNoReason,
    ]);
    assert.equal(failRes.status, 1);
    assert.match(failRes.stderr, /\[Multiple Changes\]/);

    const passRes = runCli([
      "pr-scope",
      "--target",
      repo,
      "--base",
      "master",
      "--allow-multiple",
      "--pr-body-file",
      bodyWithReason,
    ]);
    assert.equal(passRes.status, 0);
    assert.match(passRes.stderr, /\[Multiple Changes Exception\]/);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
}

// 8. Batch branch exemptions and chore/close-issue-* multi-archive exemptions (ISS-0057)
{
  assert.equal(matchesBranchPattern("epic/loop-engineering", ["epic/*", "release/*"]), true);
  assert.equal(matchesBranchPattern("release/v1.0", ["epic/*", "release/*"]), true);
  assert.equal(matchesBranchPattern("feat/alpha", ["epic/*", "release/*"]), false);

  const hotlMeta = extractBatchMetadataFromPrBody("Mode: HOTL\nReview-Unit: release/v1\n");
  assert.equal(hotlMeta.hasBatchMarker, true);
  assert.equal(hotlMeta.mode, "HOTL");

  // Allowlisted batch branch without marker or label still fails
  const denied = evaluatePrScope({
    changes: ["alpha", "beta"],
    headBranch: "epic/loop-engineering",
  });
  assert.equal(denied.ok, false);
  assert.ok(denied.errors.some((e) => e.includes("[Multiple Changes]")));

  // Allowlisted batch branch with Mode/Review-Unit passes and emits informational size summary
  const allowedBatch = evaluatePrScope({
    files: 60,
    addedLines: 2000,
    deletedLines: 500,
    changes: ["alpha", "beta"],
    headBranch: "epic/loop-engineering",
    batchMetadata: hotlMeta,
  });
  assert.equal(allowedBatch.ok, true);
  assert.equal(allowedBatch.exemptionType, "batch-branch");
  assert.ok(allowedBatch.info.some((m) => m.includes("[Batch Branch Scope]")));
  assert.ok(allowedBatch.info.some((m) => m.includes("[Batch PR Size Summary]")));
  assert.equal(allowedBatch.warnings.filter((w) => w.includes("[PR Size Warning]")).length, 0);

  // Batch label works too
  const allowedLabel = evaluatePrScope({
    changes: ["alpha", "beta"],
    headBranch: "release/v1",
    batchLabel: true,
  });
  assert.equal(allowedLabel.ok, true);
  assert.equal(allowedLabel.exemptionType, "batch-branch");

  // chore/close-issue-* with archive-only changes passes; mixing active fails
  const archiveOk = evaluatePrScope({
    changes: ["archive/2027-01-01-alpha", "archive/2027-01-01-beta"],
    headBranch: "chore/close-issue-pr-99",
  });
  assert.equal(archiveOk.ok, true);
  assert.equal(archiveOk.exemptionType, "post-merge-archive");
  assert.ok(archiveOk.info.some((m) => m.includes("[Post-Merge Archive Scope]")));

  const archiveMixed = evaluatePrScope({
    changes: ["archive/2027-01-01-alpha", "gamma"],
    headBranch: "chore/close-issue-pr-99",
  });
  assert.equal(archiveMixed.ok, false);
  assert.ok(archiveMixed.errors.some((e) => e.includes("[Multiple Changes]")));
}

console.log("PASS: PR scope and size check tests");
