import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  generateEvidenceIndex,
  isExcludedFromStaleness,
  parseEvidenceReadme,
  verifyEvidence,
} from "../src/evidence.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function makeRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-evidence-"));
  fs.mkdirSync(path.join(dir, "openspec", "changes"), { recursive: true });
  return dir;
}

function writeTasks(dir, change, content) {
  const changeDir = path.join(dir, "openspec", "changes", change);
  fs.mkdirSync(changeDir, { recursive: true });
  fs.writeFileSync(path.join(changeDir, "tasks.md"), content);
}

function writeEvidence(dir, change, taskId, files) {
  const evidenceDir = path.join(dir, "openspec", "changes", change, "evidence", taskId);
  fs.mkdirSync(evidenceDir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(evidenceDir, name), content);
  }
}

function validReadme(commit = "abc1234", extra = "") {
  return [
    "# Evidence: task 1.1",
    "",
    "- Task: 1.1 [verify] run the check",
    `- Commit: ${commit}`,
    "- Files:",
    "  - `src/example.ts`",
    "- Result: PASS",
    extra,
  ].join("\n");
}

function initGit(dir) {
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });
}

function commitAll(dir, msg) {
  execFileSync("git", ["add", "-A"], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", msg], { cwd: dir });
  return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
}

// 1. Missing README fails
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [x] 1.1 [verify] run the check\n");
    const report = verifyEvidence(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("demo/1.1") && e.includes("README.md")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 2. Complete executable evidence with index.md passes
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [x] 1.1 [verify] run the check\n");
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(),
      "check.sh": "#!/bin/sh\nexit 0\n",
      "result.txt": "EXIT_CODE=0\n",
    });
    // Without index.md fails on active change
    const missingIdx = verifyEvidence(dir);
    assert.equal(missingIdx.ok, false);
    assert.ok(missingIdx.errors.some((e) => e.includes("Missing evidence/index.md")));

    const idx = generateEvidenceIndex(dir, "demo");
    assert.equal(idx.ok, true);
    assert.ok(idx.markdown.includes("| Task | Commit | Files | Evidence path | Result |"));
    const report = verifyEvidence(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.summary.tasks, 1);
    assert.equal(report.summary.verified, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. Missing README label fails
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [x] 1.1 [verify] run the check\n");
    const readme = validReadme().replace("- Commit: abc1234\n", "");
    writeEvidence(dir, "demo", "1.1", {
      "README.md": readme,
      "check.sh": "#!/bin/sh\nexit 0\n",
      "result.txt": "EXIT_CODE=0\n",
    });
    generateEvidenceIndex(dir, "demo");
    const report = verifyEvidence(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("Missing Commit: label")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. Context review evidence passes without check.sh/result.txt (with index.md)
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [x] 1.1 [verify] review the context\n");
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(),
      "review.md": "| Viewpoint | Files | Expected | Observed | Result |\n",
    });
    generateEvidenceIndex(dir, "demo");
    const report = verifyEvidence(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. Archived changes are ignored / grandfathered
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "archive/2026-01-01-old", "- [x] 1.1 [verify] old check\n");
    const report = verifyEvidence(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.summary.tasks, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. Pending [verify] tasks are not required yet
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [ ] 1.1 [verify] run the check\n");
    const report = verifyEvidence(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.summary.tasks, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 7. Unknown --change fails
{
  const dir = makeRepo();
  try {
    const report = verifyEvidence(dir, { change: "missing" });
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("Change not found: missing")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 8. --change limits the check to the selected change
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [x] 1.1 [verify] run the check\n");
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(),
      "check.sh": "#!/bin/sh\nexit 0\n",
      "result.txt": "EXIT_CODE=0\n",
    });
    generateEvidenceIndex(dir, "demo");
    writeTasks(dir, "other", "- [x] 1.1 [verify] missing evidence\n");
    const report = verifyEvidence(dir, { change: "demo" });
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.summary.changes, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 9. parseEvidenceReadme handles single-line and bullet lists + Allow-Modified
{
  const single = parseEvidenceReadme(
    "Task: 2.2\nCommit: deadbee\nFiles: src/a.js, src/b.js\nAllow-Modified: src/b.js\nResult: PASS\n"
  );
  assert.equal(single.commit, "deadbee");
  assert.deepEqual(single.files, ["src/a.js", "src/b.js"]);
  assert.deepEqual(single.allowModified, ["src/b.js"]);

  const bullet = parseEvidenceReadme(
    "- Task: 1.1\n- Commit: abc1234\n- Files:\n  - `src/x.js`\n  - `src/y.js`\n- Result: PASS\n"
  );
  assert.deepEqual(bullet.files, ["src/x.js", "src/y.js"]);
}

// 10. isExcludedFromStaleness excludes evidence, archive, translations, roadmap, tasks, loops, issues
{
  for (const excluded of [
    "openspec/changes/demo/evidence/1.1/README.md",
    "openspec/changes/archive/2027-01-01-old/a.md",
    "docs/guide.ja.md",
    "openspec/changes/demo/i18n/ja/proposal.md",
    "docs/roadmap.md",
    "docs/roadmap.ja.md",
    "openspec/changes/demo/tasks.md",
    "docs/loops/run-1/state.json",
    "docs/issues/ISS-0001-FEATURE.md",
  ]) {
    assert.equal(isExcludedFromStaleness(excluded), true, `Expected excluded: ${excluded}`);
  }
  assert.equal(isExcludedFromStaleness("src/evidence.js"), false);
}

// 11. Git freshness: stale commit fails, modified target file fails, excluded & Allow-Modified pass, --reproduce
{
  const dir = makeRepo();
  try {
    initGit(dir);
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "example.ts"), "export const v = 1;\n");
    fs.writeFileSync(path.join(dir, "docs", "note.ja.md"), "# note\n");
    writeTasks(dir, "demo", "- [x] 1.1 [verify] run the check\n");
    const baseSha = commitAll(dir, "base");

    // Non-ancestor commit fails
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme("deadbeef1234"),
      "check.sh": "#!/bin/sh\nexit 0\n",
      "result.txt": "EXIT_CODE=0\n",
    });
    generateEvidenceIndex(dir, "demo");
    const badCommit = verifyEvidence(dir);
    assert.equal(badCommit.ok, false);
    assert.ok(badCommit.errors.some((e) => e.includes("[Stale Evidence Commit]")));

    // Valid commit + modified translation only passes
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(baseSha),
      "check.sh": "#!/bin/sh\nexit 0\n",
      "result.txt": "EXIT_CODE=0\n",
    });
    fs.writeFileSync(path.join(dir, "docs", "note.ja.md"), "# updated note\n");
    commitAll(dir, "update translation");
    generateEvidenceIndex(dir, "demo");
    const transOk = verifyEvidence(dir);
    assert.equal(transOk.ok, true, JSON.stringify(transOk.errors));

    // Modify target file -> stale failure
    fs.writeFileSync(path.join(dir, "src", "example.ts"), "export const v = 2;\n");
    commitAll(dir, "modify target");
    const staleFile = verifyEvidence(dir);
    assert.equal(staleFile.ok, false);
    assert.ok(staleFile.errors.some((e) => e.includes("[Stale Evidence File]") && e.includes("src/example.ts")));

    // Allow-Modified suppresses staleness
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(baseSha, "- Allow-Modified: src/example.ts\n"),
      "check.sh": "#!/bin/sh\nexit 0\n",
      "result.txt": "EXIT_CODE=0\n",
    });
    const idxRes = spawnSync(process.execPath, [CLI, "evidence", "--index", "--change", "demo", "--target", dir], {
      encoding: "utf8",
    });
    assert.equal(idxRes.status, 0, idxRes.stderr);

    const reproPass = spawnSync(
      process.execPath,
      [CLI, "evidence", "--check", "--change", "demo", "--reproduce", "--target", dir],
      { encoding: "utf8" }
    );
    assert.equal(reproPass.status, 0, reproPass.stderr);

    // Mismatched EXIT_CODE fails --reproduce
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(baseSha, "- Allow-Modified: src/example.ts\n"),
      "check.sh": "#!/bin/sh\nexit 2\n",
      "result.txt": "EXIT_CODE=0\n",
    });
    const reproFail = verifyEvidence(dir, { change: "demo", reproduce: true });
    assert.equal(reproFail.ok, false);
    assert.ok(reproFail.errors.some((e) => e.includes("[Evidence Reproduce Mismatch]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: evidence verification tests");
