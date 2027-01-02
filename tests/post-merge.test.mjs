import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { closeMergedPr } from "../src/post-merge.js";
import { checkRoadmap, loadIssueFiles, writeRoadmap } from "../src/roadmap.js";
import { stampTranslationFile } from "../src/i18n.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.resolve(__dirname, "..", "bin", "ai-ddd.js");

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-post-merge-"));
}

function writeFile(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, "utf8");
  return abs;
}

function makeIssueMd({ id, status = "review", change = "", sourceNum, title, titleJa }) {
  return `---
id: ${id}
status: ${status}
category: TOOL
agreed: 2026-12-20
change: ${change}
source: https://github.com/example/repo/issues/${sourceNum}
title: ${title}
title_ja: ${titleJa}
---

# ${id}: ${title}
`;
}

function setupFixture() {
  const root = makeTempDir();
  writeFile(
    root,
    "docs/issues/ISS-0034-FEATURE.md",
    makeIssueMd({
      id: "ISS-0034-FEATURE",
      status: "review",
      change: "post-merge-close",
      sourceNum: 34,
      title: "Automate close",
      titleJa: "自動クローズ",
    })
  );
  writeFile(root, "docs/issues/ISS-0034-FEATURE.ja.md", "# ISS-0034-FEATURE: 自動クローズ\n");
  stampTranslationFile(root, "docs/issues/ISS-0034-FEATURE.ja.md");
  writeFile(
    root,
    "openspec/changes/post-merge-close/proposal.md",
    "# Proposal\nIssue: ISS-0034-FEATURE\n\n## Why\nTest.\n"
  );
  writeFile(root, "openspec/changes/post-merge-close/tasks.md", "- [x] 1.1 Done\n");
  writeFile(
    root,
    "openspec/changes/unrelated-active/proposal.md",
    "# Proposal\nIssue: ISS-0035-CHORE\n\n## Why\nKeep active.\n"
  );
  writeFile(
    root,
    "docs/issues/ISS-0035-CHORE.md",
    makeIssueMd({
      id: "ISS-0035-CHORE",
      status: "proposed",
      change: "unrelated-active",
      sourceNum: 35,
      title: "Unrelated task",
      titleJa: "無関係な作業",
    })
  );
  writeRoadmap(root, loadIssueFiles(root).issues);
  return root;
}

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    console.error(`  FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

console.log("Running post-merge.test.mjs...");

test("archives only matched change, marks issue done, re-stamps .ja.md, and refreshes roadmap", () => {
  const root = setupFixture();
  const beforeJa = fs.readFileSync(path.join(root, "docs/issues/ISS-0034-FEATURE.ja.md"), "utf8");
  const res = closeMergedPr(root, {
    changedFiles: ["openspec/changes/post-merge-close/proposal.md", "src/post-merge.js"],
    date: "2026-12-20",
  });

  assert.equal(res.ok, true);
  assert.equal(res.skipped, false);
  assert.equal(res.source, "proposal");
  assert.deepEqual(res.githubIssueNumbers, [34]);
  assert.equal(res.archivedChanges.length, 1);
  assert.equal(res.updatedIssues.length, 1);
  assert.deepEqual(res.stampedTranslations, ["docs/issues/ISS-0034-FEATURE.ja.md"]);

  assert.equal(fs.existsSync(path.join(root, "openspec/changes/post-merge-close")), false);
  assert.equal(
    fs.existsSync(path.join(root, "openspec/changes/archive/2026-12-20-post-merge-close/proposal.md")),
    true
  );
  // Unrelated active change must remain untouched
  assert.equal(fs.existsSync(path.join(root, "openspec/changes/unrelated-active")), true);

  const afterJa = fs.readFileSync(path.join(root, "docs/issues/ISS-0034-FEATURE.ja.md"), "utf8");
  assert.notEqual(afterJa, beforeJa, "expected .ja.md SHA-256 stamp to update");

  const roadmapEn = fs.readFileSync(path.join(root, "docs/roadmap.md"), "utf8");
  assert.equal(roadmapEn.includes("ISS-0034-FEATURE"), false);
  assert.equal(roadmapEn.includes("ISS-0035-CHORE"), true);

  const check = checkRoadmap(root);
  assert.equal(check.ok, true, check.errors.join("\n"));
  fs.rmSync(root, { recursive: true, force: true });
});

test("falls back to PR body closing keywords when no change diff is present", () => {
  const root = setupFixture();
  const res = closeMergedPr(root, {
    changedFiles: ["README.md"],
    prTitle: "fix: docs update",
    prBody: "Small follow-up.\n\nCloses #34",
    date: "2026-12-20",
  });

  assert.equal(res.ok, true);
  assert.equal(res.skipped, false);
  assert.equal(res.source, "pr-metadata");
  assert.deepEqual(res.matchedIssues, ["ISS-0034-FEATURE"]);
  assert.deepEqual(res.matchedChanges, ["post-merge-close"]);
  assert.deepEqual(res.githubIssueNumbers, [34]);
  assert.equal(
    fs.existsSync(path.join(root, "openspec/changes/archive/2026-12-20-post-merge-close")),
    true
  );
  fs.rmSync(root, { recursive: true, force: true });
});

test("processes multiple matched changes and issues sequentially", () => {
  const root = setupFixture();
  const res = closeMergedPr(root, {
    changedFiles: [
      "openspec/changes/post-merge-close/tasks.md",
      "openspec/changes/unrelated-active/tasks.md",
    ],
    date: "2026-12-20",
  });

  assert.equal(res.ok, true);
  assert.deepEqual(res.matchedIssues, ["ISS-0034-FEATURE", "ISS-0035-CHORE"]);
  assert.deepEqual(res.githubIssueNumbers, [34, 35]);
  assert.equal(res.archivedChanges.length, 2);
  assert.equal(res.updatedIssues.length, 2);
  assert.equal(
    fs.existsSync(path.join(root, "openspec/changes/archive/2026-12-20-post-merge-close")),
    true
  );
  assert.equal(
    fs.existsSync(path.join(root, "openspec/changes/archive/2026-12-20-unrelated-active")),
    true
  );
  fs.rmSync(root, { recursive: true, force: true });
});

test("skips cleanly when no issue or active change matches", () => {
  const root = setupFixture();
  const res = closeMergedPr(root, {
    changedFiles: ["README.md"],
    prTitle: "chore: typo fix",
    prBody: "No linked issue.",
    date: "2026-12-20",
  });

  assert.equal(res.ok, true);
  assert.equal(res.skipped, true);
  assert.equal(fs.existsSync(path.join(root, "openspec/changes/post-merge-close")), true);
  fs.rmSync(root, { recursive: true, force: true });
});

test("fails without overwriting when archive destination already exists", () => {
  const root = setupFixture();
  writeFile(root, "openspec/changes/archive/2026-12-20-post-merge-close/marker.txt", "keep");
  const res = closeMergedPr(root, {
    changedFiles: ["openspec/changes/post-merge-close/proposal.md"],
    date: "2026-12-20",
  });

  assert.equal(res.ok, false);
  assert.equal(res.errors.some((e) => e.includes("Archive Destination Exists")), true);
  assert.equal(fs.existsSync(path.join(root, "openspec/changes/post-merge-close")), true);
  assert.equal(
    fs.readFileSync(
      path.join(root, "openspec/changes/archive/2026-12-20-post-merge-close/marker.txt"),
      "utf8"
    ),
    "keep"
  );
  fs.rmSync(root, { recursive: true, force: true });
});

test("makes no partial mutations when a second target archive destination collides", () => {
  const root = setupFixture();
  const beforeRoadmap = fs.readFileSync(path.join(root, "docs/roadmap.md"), "utf8");
  const beforeJa = fs.readFileSync(path.join(root, "docs/issues/ISS-0034-FEATURE.ja.md"), "utf8");
  // First target (post-merge-close) is free; second target (unrelated-active) already exists.
  writeFile(root, "openspec/changes/archive/2026-12-20-unrelated-active/marker.txt", "keep");

  const res = closeMergedPr(root, {
    changedFiles: [
      "openspec/changes/post-merge-close/proposal.md",
      "openspec/changes/unrelated-active/proposal.md",
    ],
    date: "2026-12-20",
  });

  assert.equal(res.ok, false);
  assert.equal(res.archivedChanges.length, 0);
  assert.equal(res.updatedIssues.length, 0);
  assert.equal(res.stampedTranslations.length, 0);
  assert.equal(res.errors.some((e) => e.includes("2026-12-20-unrelated-active")), true);

  // Neither change moved
  assert.equal(fs.existsSync(path.join(root, "openspec/changes/post-merge-close")), true);
  assert.equal(
    fs.existsSync(path.join(root, "openspec/changes/archive/2026-12-20-post-merge-close")),
    false
  );
  assert.equal(fs.existsSync(path.join(root, "openspec/changes/unrelated-active")), true);
  assert.equal(
    fs.readFileSync(
      path.join(root, "openspec/changes/archive/2026-12-20-unrelated-active/marker.txt"),
      "utf8"
    ),
    "keep"
  );

  // Issues, translations, and roadmap remained untouched
  const issue34 = loadIssueFiles(root).issues.find((i) => i.id === "ISS-0034-FEATURE");
  const issue35 = loadIssueFiles(root).issues.find((i) => i.id === "ISS-0035-CHORE");
  assert.equal(issue34.status, "review");
  assert.equal(issue35.status, "proposed");
  assert.equal(
    fs.readFileSync(path.join(root, "docs/issues/ISS-0034-FEATURE.ja.md"), "utf8"),
    beforeJa
  );
  assert.equal(fs.readFileSync(path.join(root, "docs/roadmap.md"), "utf8"), beforeRoadmap);

  fs.rmSync(root, { recursive: true, force: true });
});

test("supports --dry-run via CLI without mutating files", () => {
  const root = setupFixture();
  const changedFile = writeFile(
    root,
    ".tmp-changed.txt",
    "openspec/changes/post-merge-close/proposal.md\n"
  );
  const out = execFileSync(
    process.execPath,
    [
      BIN,
      "roadmap",
      "--close",
      "--target",
      root,
      "--changed-files",
      changedFile,
      "--date",
      "2026-12-20",
      "--dry-run",
      "--json",
    ],
    { encoding: "utf8" }
  );
  const parsed = JSON.parse(out);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.dryRun, true);
  assert.equal(parsed.archivedChanges.length, 1);
  assert.equal(parsed.updatedIssues.length, 1);
  assert.equal(fs.existsSync(path.join(root, "openspec/changes/post-merge-close")), true);
  assert.equal(fs.existsSync(path.join(root, "openspec/changes/archive")), false);
  fs.rmSync(root, { recursive: true, force: true });
});

test("returns mode-aware followupMergePolicy for HITL, HOTL, and HOOTL", () => {
  const root = setupFixture();
  const changed = ["openspec/changes/post-merge-close/proposal.md"];

  const hitl = closeMergedPr(root, {
    changedFiles: changed,
    prBody: "Standard PR",
    dryRun: true,
    date: "2027-01-02",
  });
  assert.equal(hitl.reviewMode, "HITL");
  assert.equal(hitl.followupMergePolicy, "human");

  const hotl = closeMergedPr(root, {
    changedFiles: changed,
    prBody: "Mode: HOTL\nReview-Unit: release/v1\n",
    dryRun: true,
    date: "2027-01-02",
  });
  assert.equal(hotl.reviewMode, "HOTL");
  assert.equal(hotl.reviewUnit, "release/v1");
  assert.equal(hotl.followupMergePolicy, "human");

  const hootl = closeMergedPr(root, {
    changedFiles: changed,
    prBody: "Mode: HOOTL\nReview-Unit: goal-1\n",
    dryRun: true,
    date: "2027-01-02",
  });
  assert.equal(hootl.reviewMode, "HOOTL");
  assert.equal(hootl.followupMergePolicy, "auto");

  fs.rmSync(root, { recursive: true, force: true });
});

if (process.exitCode) {
  process.exit(process.exitCode);
}
console.log(`All ${passed} post-merge tests passed.`);
