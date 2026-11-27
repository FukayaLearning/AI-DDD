import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { verifyEvidence } from "../src/evidence.js";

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

function validReadme() {
  return [
    "# Evidence: task 1.1",
    "",
    "- Task: 1.1 [verify] run the check",
    "- Commit: abc1234",
    "- Files:",
    "  - `src/example.ts`",
    "- Result: PASS",
    "",
  ].join("\n");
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

// 2. Complete executable evidence passes
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [x] 1.1 [verify] run the check\n");
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(),
      "check.sh": "#!/bin/sh\nexit 0\n",
      "result.txt": "EXIT_CODE=0\n",
    });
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
    const report = verifyEvidence(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("Missing Commit: label")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. Context review evidence passes without check.sh/result.txt
{
  const dir = makeRepo();
  try {
    writeTasks(dir, "demo", "- [x] 1.1 [verify] review the context\n");
    writeEvidence(dir, "demo", "1.1", {
      "README.md": validReadme(),
      "review.md": "| Viewpoint | Files | Expected | Observed | Result |\n",
    });
    const report = verifyEvidence(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. Archived changes are ignored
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
    writeTasks(dir, "other", "- [x] 1.1 [verify] missing evidence\n");
    const report = verifyEvidence(dir, { change: "demo" });
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.summary.changes, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: evidence verification tests");
