import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  parseFrontMatter,
  parseIssueId,
  validateIssueFileName,
  readIssueFile,
  STATUSES,
  CATEGORIES,
} from "../src/roadmap.js";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-roadmap-"));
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

console.log("PASS: roadmap front-matter and issue ID tests");
