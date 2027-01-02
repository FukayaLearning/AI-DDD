import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  parseFrontMatter,
  parseIssueId,
  validateIssueFileName,
  readIssueFile,
  loadIssueFiles,
  renderRoadmap,
  writeRoadmap,
  checkRoadmap,
  checkSubIssueCreation,
  buildIssueFlowReport,
  STATUSES,
  CATEGORIES,
  ORIGINS,
} from "../src/roadmap.js";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-roadmap-"));
}

function writeIssue(dir, fileName, fields = {}, body = null) {
  const issuesDir = path.join(dir, "docs", "issues");
  fs.mkdirSync(issuesDir, { recursive: true });
  const data = {
    id: fileName.replace(/\.md$/, ""),
    status: "ready",
    category: "QUAL",
    agreed: "2026-11-30",
    change: "",
    source: "https://github.com/FukayaLearning/AI-DDD/issues/10",
    title: "Title",
    title_ja: "標題",
    ...fields,
  };
  const lines = ["---"];
  for (const [key, value] of Object.entries(data)) {
    lines.push(`${key}: ${value}`);
  }
  lines.push("---", "", body ?? `# ${data.id}: ${data.title}`);
  fs.writeFileSync(path.join(issuesDir, fileName), lines.join("\n"));
}

function writeProposal(dir, change, content) {
  const changeDir = path.join(dir, "openspec", "changes", change);
  fs.mkdirSync(changeDir, { recursive: true });
  fs.writeFileSync(path.join(changeDir, "proposal.md"), content);
}

function makeValidRepo() {
  const dir = makeTempDir();
  writeIssue(dir, "ISS-0010-FEATURE.md", {
    id: "ISS-0010-FEATURE",
    status: "proposed",
    change: "roadmap-and-issue-ids",
    title: "Roadmap and issue IDs",
    title_ja: "ロードマップと課題ID",
  });
  writeProposal(dir, "roadmap-and-issue-ids", "# Proposal\n\nIssue: ISS-0010-FEATURE\n\n## Why\n");
  const loaded = loadIssueFiles(dir);
  writeRoadmap(dir, loaded.issues);
  return dir;
}

function git(dir, args) {
  return execFileSync("git", ["-C", dir, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function initGitRepo(dir) {
  git(dir, ["init"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "user.name", "Test"]);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "initial"]);
}

// 1. parseFrontMatter parses scalar keys and strips inline comments
{
  const content = [
    "---",
    "id: ISS-0010-FEATURE",
    "status: ready            # ready / proposed / review",
    "category: QUAL",
    "agreed: 2026-11-30",
    "change: roadmap-and-issue-ids",
    "source: https://github.com/FukayaLearning/AI-DDD/issues/10",
    "---",
    "",
    "# ISS-0010-FEATURE: title",
    "",
    "body",
  ].join("\n");
  const { data, body } = parseFrontMatter(content);
  assert.equal(data.id, "ISS-0010-FEATURE");
  assert.equal(data.status, "ready");
  assert.equal(data.category, "QUAL");
  assert.equal(data.agreed, "2026-11-30");
  assert.equal(data.change, "roadmap-and-issue-ids");
  assert.equal(data.source, "https://github.com/FukayaLearning/AI-DDD/issues/10");
  assert.ok(body.trim().startsWith("# ISS-0010-FEATURE: title"));
}

// 2. Quoted values keep hash characters
{
  const { data } = parseFrontMatter('---\ntitle: "A # B"\n---\n');
  assert.equal(data.title, "A # B");
}

// 3. Unterminated front-matter is rejected
{
  assert.throws(() => parseFrontMatter("---\nid: ISS-0010-FEATURE\n"), /Unterminated front-matter/);
}

// 4. Content without front-matter returns empty data
{
  const { data, body } = parseFrontMatter("# no front matter\n");
  assert.deepEqual(data, {});
  assert.equal(body, "# no front matter\n");
}

// 5. Issue IDs accept ISS and ISS2 with the required widths
{
  assert.deepEqual(parseIssueId("ISS-0010-FEATURE"), {
    namespace: "ISS",
    number: "0010",
    type: "FEATURE",
  });
  assert.deepEqual(parseIssueId("ISS2-10000-CHORE"), {
    namespace: "ISS2",
    number: "10000",
    type: "CHORE",
  });
  assert.equal(parseIssueId("ISS-10-FEATURE"), null);
  assert.equal(parseIssueId("ISS-0010-BUG"), null);
  assert.equal(parseIssueId("ISS2-010-FEATURE"), null);
  assert.equal(parseIssueId("ISS-0010-FEATURE "), null);
}

// 6. File names must match the issue ID
{
  assert.deepEqual(validateIssueFileName("ISS-0010-FEATURE.md", "ISS-0010-FEATURE"), []);
  const errors = validateIssueFileName("ISS-0010-CHORE.md", "ISS-0010-FEATURE");
  assert.equal(errors.length, 1);
  assert.match(errors[0], /\[File Name Mismatch\]/);
}

// 7. Valid issue file is parsed without errors
{
  const dir = makeTempDir();
  try {
    const file = path.join(dir, "ISS-0010-FEATURE.md");
    fs.writeFileSync(
      file,
      [
        "---",
        "id: ISS-0010-FEATURE",
        "status: proposed",
        "category: QUAL",
        "agreed: 2026-11-30",
        "change: roadmap-and-issue-ids",
        "source: https://github.com/FukayaLearning/AI-DDD/issues/10",
        "title: Roadmap and issue IDs",
        "title_ja: ロードマップと課題ID",
        "---",
        "",
        "# ISS-0010-FEATURE: Roadmap and issue IDs",
      ].join("\n")
    );
    const issue = readIssueFile(file);
    assert.equal(issue.errors.length, 0, JSON.stringify(issue.errors));
    assert.equal(issue.id, "ISS-0010-FEATURE");
    assert.equal(issue.namespace, "ISS");
    assert.equal(issue.number, "0010");
    assert.equal(issue.type, "FEATURE");
    assert.equal(issue.status, "proposed");
    assert.equal(issue.category, "QUAL");
    assert.equal(issue.agreed, "2026-11-30");
    assert.equal(issue.change, "roadmap-and-issue-ids");
    assert.equal(issue.source, "https://github.com/FukayaLearning/AI-DDD/issues/10");
    assert.equal(issue.title, "Roadmap and issue IDs");
    assert.equal(issue.titleJa, "ロードマップと課題ID");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 8. File name mismatch and missing fields are reported
{
  const dir = makeTempDir();
  try {
    const file = path.join(dir, "ISS-0010-CHORE.md");
    fs.writeFileSync(file, ["---", "id: ISS-0010-FEATURE", "---", ""].join("\n"));
    const issue = readIssueFile(file);
    assert.ok(issue.errors.some((e) => e.includes("[File Name Mismatch]")));
    assert.ok(issue.errors.some((e) => e.includes("[Missing Field]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 9. Invalid issue ID in front-matter is reported
{
  const dir = makeTempDir();
  try {
    const file = path.join(dir, "ISS-0010-FEATURE.md");
    fs.writeFileSync(
      file,
      [
        "---",
        "id: ISS-10-FEATURE",
        "status: ready",
        "category: QUAL",
        "agreed: 2026-11-30",
        "change:",
        "source: https://github.com/FukayaLearning/AI-DDD/issues/10",
        "---",
        "",
      ].join("\n")
    );
    const issue = readIssueFile(file);
    assert.ok(issue.errors.some((e) => e.includes("[Invalid Issue ID]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 10. Status and category value domains are exposed for later checks
{
  assert.deepEqual(STATUSES, ["ready", "proposed", "review", "done", "hold", "rejected"]);
  assert.deepEqual(CATEGORIES, ["BUG", "QUAL", "DOC", "LOC", "ARCH", "TOOL"]);
}

// 11. loadIssueFiles reads docs/issues and sorts by issue number
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0011-CHORE.md", {
      id: "ISS-0011-CHORE",
      category: "LOC",
      title: "Japanese specs",
      title_ja: "日本語版 spec",
    });
    writeIssue(dir, "ISS-0010-FEATURE.md", {
      id: "ISS-0010-FEATURE",
      status: "proposed",
      change: "roadmap-and-issue-ids",
      title: "Roadmap and issue IDs",
      title_ja: "ロードマップと課題ID",
    });
    writeIssue(dir, "ISS-0012-CHORE.md", {
      id: "ISS-0012-CHORE",
      status: "done",
      category: "ARCH",
      title: "Conversion procedure",
      title_ja: "変換手順",
    });

    const loaded = loadIssueFiles(dir);
    assert.equal(loaded.exists, true);
    assert.equal(loaded.errors.length, 0, JSON.stringify(loaded.errors));
    assert.deepEqual(
      loaded.issues.map((i) => i.id),
      ["ISS-0010-FEATURE", "ISS-0011-CHORE", "ISS-0012-CHORE"]
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 12. Missing docs/issues is reported as not existing
{
  const dir = makeTempDir();
  try {
    const loaded = loadIssueFiles(dir);
    assert.equal(loaded.exists, false);
    assert.deepEqual(loaded.issues, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 13. Render excludes done/rejected and selects title by locale
{
  const issues = [
    {
      id: "ISS-0010-FEATURE",
      category: "QUAL",
      title: "Roadmap and issue IDs",
      titleJa: "ロードマップと課題ID",
      agreed: "2026-11-30",
      change: "roadmap-and-issue-ids",
      status: "proposed",
    },
    {
      id: "ISS-0011-CHORE",
      category: "LOC",
      title: "Japanese specs",
      titleJa: "日本語版 spec",
      agreed: "2026-11-30",
      change: "",
      status: "ready",
    },
    {
      id: "ISS-0012-CHORE",
      category: "ARCH",
      title: "Conversion procedure",
      titleJa: "変換手順",
      agreed: "2026-11-30",
      change: "",
      status: "done",
    },
    {
      id: "ISS-0013-CHORE",
      category: "DOC",
      title: "Rejected",
      titleJa: "却下",
      agreed: "2026-11-30",
      change: "",
      status: "rejected",
    },
  ];

  const en = renderRoadmap(issues, { locale: "en" });
  assert.match(en, /generated by ai-ddd roadmap; do not edit/);
  assert.ok(en.includes("| ISS-0010-FEATURE | QUAL | Roadmap and issue IDs |"));
  assert.ok(en.includes("| ISS-0011-CHORE | LOC | Japanese specs |"));
  assert.ok(!en.includes("ISS-0012-CHORE"));
  assert.ok(!en.includes("ISS-0013-CHORE"));
  assert.ok(en.includes("| :--- | :--- | :--- | :--- | :--- | :--- |"));

  const ja = renderRoadmap(issues, { locale: "ja" });
  assert.match(ja, /# ロードマップ/);
  assert.ok(ja.includes("ロードマップと課題ID"));
  assert.ok(ja.includes("日本語版 spec"));
  assert.ok(!ja.includes("変換手順"));
  assert.ok(!ja.includes("却下"));
}

// 14. writeRoadmap writes both English and Japanese roadmaps
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", {
      id: "ISS-0010-FEATURE",
      status: "proposed",
      change: "roadmap-and-issue-ids",
      title: "Roadmap and issue IDs",
      title_ja: "ロードマップと課題ID",
    });
    const loaded = loadIssueFiles(dir);
    const paths = writeRoadmap(dir, loaded.issues);
    assert.ok(fs.existsSync(paths.enPath));
    assert.ok(fs.existsSync(paths.jaPath));
    assert.match(fs.readFileSync(paths.enPath, "utf8"), /Roadmap and issue IDs/);
    assert.match(fs.readFileSync(paths.jaPath, "utf8"), /ロードマップと課題ID/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 15. Valid repository passes the roadmap check
{
  const dir = makeValidRepo();
  try {
    const report = checkRoadmap(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.skipped, false);
    assert.equal(report.summary.issues, 1);
    assert.equal(report.summary.proposals, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 16. Duplicate issue IDs are rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { id: "ISS-0010-FEATURE" });
    writeIssue(dir, "ISS-0011-CHORE.md", { id: "ISS-0010-FEATURE" });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Duplicate Issue ID]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 17. Invalid status is rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { status: "doing" });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Invalid Status]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 18. Invalid category is rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { category: "FOO" });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Invalid Category]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 19. Invalid agreed date is rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { agreed: "2026/11/30" });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Invalid Agreed Date]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 20. Proposed issue without a change is rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { status: "proposed", change: "" });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Missing Change]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 21. Missing change directory is rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { status: "proposed", change: "missing-change" });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Missing Change Directory]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 22. Missing proposal Issue line is rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { status: "ready" });
    writeProposal(dir, "demo", "# Proposal\n\n## Why\n");
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Missing Issue Line]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 23. Orphan proposal issue reference is rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { status: "ready" });
    writeProposal(dir, "demo", "# Proposal\n\nIssue: ISS-0099-FEATURE\n\n## Why\n");
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Orphan Issue Reference]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 24. Stale roadmap is rejected
{
  const dir = makeValidRepo();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", {
      id: "ISS-0010-FEATURE",
      status: "review",
      change: "roadmap-and-issue-ids",
      title: "Roadmap and issue IDs",
      title_ja: "ロードマップと課題ID",
    });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Stale Roadmap]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 25. Missing roadmap files are rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", { status: "ready" });
    const report = checkRoadmap(dir);
    assert.ok(report.errors.some((e) => e.includes("[Missing Roadmap]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 26. Projects without docs/issues are skipped
{
  const dir = makeTempDir();
  try {
    const report = checkRoadmap(dir);
    assert.equal(report.ok, true);
    assert.equal(report.skipped, true);
    assert.deepEqual(report.errors, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 27. Base check passes when the base is an ancestor
{
  const dir = makeValidRepo();
  try {
    initGitRepo(dir);
    git(dir, ["branch", "base"]);
    const report = checkRoadmap(dir, { base: "base" });
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.base.skipped, false);
    assert.equal(report.base.behind, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 28. Base check fails when the branch is behind
{
  const dir = makeValidRepo();
  try {
    initGitRepo(dir);
    git(dir, ["branch", "base"]);
    git(dir, ["checkout", "-b", "feature"]);
    fs.appendFileSync(
      path.join(dir, "docs", "issues", "ISS-0010-FEATURE.md"),
      "\n<!-- feature -->\n"
    );
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-m", "feature"]);

    git(dir, ["checkout", "base"]);
    fs.appendFileSync(
      path.join(dir, "docs", "issues", "ISS-0010-FEATURE.md"),
      "\n<!-- base -->\n"
    );
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-m", "base"]);
    git(dir, ["checkout", "feature"]);

    const report = checkRoadmap(dir, { base: "base" });
    assert.equal(report.ok, false);
    assert.equal(report.base.behind, true);
    assert.ok(report.errors.some((e) => e.includes("[Base Branch Behind]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 29. Missing base ref fails
{
  const dir = makeValidRepo();
  try {
    initGitRepo(dir);
    const report = checkRoadmap(dir, { base: "nonexistent" });
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Base Ref Not Found]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 30. Non-Git target skips the base check
{
  const dir = makeValidRepo();
  try {
    const report = checkRoadmap(dir, { base: "master" });
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.base.skipped, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 31. Derived locale sibling issue files (e.g. .ja.md, .pt-BR.md) are skipped
{
  const dir = makeValidRepo();
  try {
    fs.writeFileSync(
      path.join(dir, "docs", "issues", "ISS-0010-FEATURE.ja.md"),
      "<!-- ai-ddd-translation: source=ISS-0010-FEATURE.md sha256=0000000000000000000000000000000000000000000000000000000000000000 locale=ja -->\n\n# 日本語\n",
      "utf8"
    );
    fs.writeFileSync(
      path.join(dir, "docs", "issues", "ISS-0010-FEATURE.pt-BR.md"),
      "<!-- ai-ddd-translation: source=ISS-0010-FEATURE.md sha256=0000000000000000000000000000000000000000000000000000000000000000 locale=pt-BR -->\n\n# Português\n",
      "utf8"
    );
    const loaded = loadIssueFiles(dir);
    assert.equal(loaded.errors.length, 0, JSON.stringify(loaded.errors));
    assert.equal(loaded.issues.length, 1);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 32. Ready issue with undecided top-level parameter fails
{
  const dir = makeTempDir();
  try {
    writeIssue(
      dir,
      "ISS-0022-FEATURE.md",
      { id: "ISS-0022-FEATURE", status: "ready", change: "" },
      "# ISS-0022-FEATURE\n\n## Parameters\n\n* [ ] 1. Open question\n  * [ ] Option A\n"
    );
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => e.includes("[Undecided Parameters]")),
      JSON.stringify(report.errors)
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 33. Ready issue with decided parameter and indented unchosen option passes
{
  const dir = makeTempDir();
  try {
    writeIssue(
      dir,
      "ISS-0022-FEATURE.md",
      { id: "ISS-0022-FEATURE", status: "ready", change: "" },
      "# ISS-0022-FEATURE\n\n## Parameters\n\n* [x] 1. Decided: Option A\n  * [x] Option A\n  * [ ] Option B\n"
    );
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 34. Hold issue with undecided parameter passes (ready-only check)
{
  const dir = makeTempDir();
  try {
    writeIssue(
      dir,
      "ISS-0022-FEATURE.md",
      { id: "ISS-0022-FEATURE", status: "hold", change: "" },
      "# ISS-0022-FEATURE\n\n## Parameters\n\n* [ ] 1. Still open\n"
    );
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 35. Proposed/review issue pointing only to an archived change fails
{
  const dir = makeTempDir();
  try {
    fs.mkdirSync(path.join(dir, "openspec", "changes", "archive", "2026-12-01-old-change"), {
      recursive: true,
    });
    writeIssue(dir, "ISS-0010-FEATURE.md", {
      id: "ISS-0010-FEATURE",
      status: "proposed",
      change: "old-change",
    });
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => e.includes("[Archived Change]")),
      JSON.stringify(report.errors)
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 36. Done issue pointing only to an active change fails
{
  const dir = makeTempDir();
  try {
    writeProposal(dir, "still-active", "# Proposal\n\nIssue: ISS-0010-FEATURE\n");
    writeIssue(dir, "ISS-0010-FEATURE.md", {
      id: "ISS-0010-FEATURE",
      status: "done",
      change: "still-active",
    });
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => e.includes("[Unarchived Change]")),
      JSON.stringify(report.errors)
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 37. Done issue with empty change is allowed (docs-only issue)
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0010-FEATURE.md", {
      id: "ISS-0010-FEATURE",
      status: "done",
      change: "",
    });
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 38. Valid ai-sub-issue passes checkRoadmap and renders delegated:<date>
{
  const dir = makeTempDir();
  try {
    assert.deepEqual(ORIGINS, ["human", "ai-sub-issue"]);
    writeIssue(dir, "ISS-0001-FEATURE.md", { id: "ISS-0001-FEATURE", agreed: "2027-01-01" });
    writeIssue(dir, "ISS-0002-HOTFIX.md", {
      id: "ISS-0002-HOTFIX",
      agreed: "",
      origin: "ai-sub-issue",
      parent: "ISS-0001-FEATURE",
      delegated_at: "2027-01-02",
      title: "Fix retry bug",
      title_ja: "リトライバグ修正",
    });
    const issues = loadIssueFiles(dir).issues;
    writeRoadmap(dir, issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    const md = renderRoadmap(issues, { locale: "en" });
    assert.ok(md.includes("delegated:2027-01-02"), md);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 39. Misrepresented Human Agreement, Invalid Origin, cycle, and missing parent are rejected
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0001-FEATURE.md", { id: "ISS-0001-FEATURE", agreed: "2027-01-01" });
    writeIssue(dir, "ISS-0002-HOTFIX.md", {
      id: "ISS-0002-HOTFIX",
      agreed: "2027-01-02",
      origin: "ai-sub-issue",
      parent: "ISS-0001-FEATURE",
      delegated_at: "2027-01-02",
    });
    writeIssue(dir, "ISS-0003-HOTFIX.md", {
      id: "ISS-0003-HOTFIX",
      agreed: "",
      origin: "bot",
    });
    writeIssue(dir, "ISS-0004-HOTFIX.md", {
      id: "ISS-0004-HOTFIX",
      agreed: "",
      origin: "ai-sub-issue",
      parent: "ISS-0005-HOTFIX",
      delegated_at: "2027-01-02",
    });
    writeIssue(dir, "ISS-0005-HOTFIX.md", {
      id: "ISS-0005-HOTFIX",
      agreed: "",
      origin: "ai-sub-issue",
      parent: "ISS-0004-HOTFIX",
      delegated_at: "2027-01-02",
    });
    writeIssue(dir, "ISS-0006-HOTFIX.md", {
      id: "ISS-0006-HOTFIX",
      agreed: "",
      origin: "ai-sub-issue",
      parent: "ISS-0999-FEATURE",
      delegated_at: "2027-01-02",
    });
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Misrepresented Human Agreement]")));
    assert.ok(report.errors.some((e) => e.includes("[Invalid Origin]")));
    assert.ok(report.errors.some((e) => e.includes("[Parent Cycle]")));
    assert.ok(report.errors.some((e) => e.includes("ISS-0999-FEATURE")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 40. ai-sub-issue ready still enforces [Undecided Parameters]
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0001-FEATURE.md", { id: "ISS-0001-FEATURE", agreed: "2027-01-01" });
    writeIssue(
      dir,
      "ISS-0002-HOTFIX.md",
      {
        id: "ISS-0002-HOTFIX",
        status: "ready",
        agreed: "",
        origin: "ai-sub-issue",
        parent: "ISS-0001-FEATURE",
        delegated_at: "2027-01-02",
      },
      "# ISS-0002-HOTFIX\n\n## Parameters\n\n* [ ] 1. Open question\n"
    );
    writeRoadmap(dir, loadIssueFiles(dir).issues);
    const report = checkRoadmap(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Undecided Parameters]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 41. checkSubIssueCreation enforces sibling dedup and per-parent / per-loop caps with escalation
{
  const dir = makeTempDir();
  try {
    writeIssue(dir, "ISS-0001-FEATURE.md", { id: "ISS-0001-FEATURE", agreed: "2027-01-01" });
    writeIssue(dir, "ISS-0002-HOTFIX.md", {
      id: "ISS-0002-HOTFIX",
      agreed: "",
      origin: "ai-sub-issue",
      parent: "ISS-0001-FEATURE",
      delegated_at: "2027-01-02",
      title: "Fix retry timeout handling in gateway",
    });
    const exactDup = checkSubIssueCreation({
      targetDir: dir,
      parentId: "ISS-0001-FEATURE",
      title: "fix retry timeout handling in gateway!",
    });
    assert.equal(exactDup.allowed, false);
    assert.equal(exactDup.duplicateOf, "ISS-0002-HOTFIX");

    const nearDup = checkSubIssueCreation({
      targetDir: dir,
      parentId: "ISS-0001-FEATURE",
      title: "Fix retry timeout handling in payment gateway",
    });
    assert.equal(nearDup.allowed, false);
    assert.equal(nearDup.duplicateOf, "ISS-0002-HOTFIX");

    const parentCapped = checkSubIssueCreation({
      targetDir: dir,
      parentId: "ISS-0001-FEATURE",
      title: "Add separate metrics export",
      maxPerParent: 1,
    });
    assert.equal(parentCapped.allowed, false);
    assert.equal(parentCapped.escalate, true);

    const loopCapped = checkSubIssueCreation({
      targetDir: dir,
      parentId: "ISS-0001-FEATURE",
      title: "Add separate metrics export",
      maxPerParent: 5,
      maxPerLoop: 1,
    });
    assert.equal(loopCapped.allowed, false);
    assert.equal(loopCapped.escalate, true);

    const flow = buildIssueFlowReport({ targetDir: dir });
    assert.equal(flow.byOrigin.human.total, 1);
    assert.equal(flow.byOrigin["ai-sub-issue"].total, 1);
    assert.equal(flow.byParent["ISS-0001-FEATURE"].length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: roadmap front-matter, issue ID, generation, check, and base sync tests");
