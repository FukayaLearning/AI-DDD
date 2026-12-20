import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { verifyGlossary, parseTermIds } from "../src/glossary.js";
import { stampTranslationFile } from "../src/i18n.js";

const DEFAULT_MASTER = `# Glossary

## Two vocabulary layers

| Layer | Location |
| :--- | :--- |
| Platform meta vocabulary | \`docs/glossary.md\` |

## Platform Meta Terms

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | A specification style. |
| Request | Request | A human need. |
| Issue | Issue | A problem. See [issue rules](issue-rules.md#rules). |
| Requirement Specification | Requirement Specification | A behavior contract. |
| Design | Design | How a requirement is realized. |

## Tools and Agents

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| OpenSpec | OpenSpec | A spec-driven workflow. |
`;

const DEFAULT_JA = `# 用語集

## プラットフォームのメタ用語

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | 仕様記法。 |
| Request | 要求 | 人間のニーズ。 |
| Issue | 課題 | 問題。[issue rules](issue-rules.md#rules) を参照。 |
| Requirement Specification | 要件・仕様 | 振る舞いの契約。 |
| Design | 設計 | 要件の実現方法。 |

## ツールとエージェント

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| OpenSpec | OpenSpec | 仕様駆動ワークフロー。 |
`;

function makeFixture({
  master = DEFAULT_MASTER,
  ja = DEFAULT_JA,
  stamp = true,
  issueRules = "# Rules\n\nRules body.\n",
} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-glossary-"));
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "issue-rules.md"), issueRules);
  if (master !== null) {
    fs.writeFileSync(path.join(dir, "docs", "glossary.md"), master);
  }
  if (ja !== null) {
    fs.writeFileSync(path.join(dir, "docs", "glossary.ja.md"), ja);
    if (stamp && master !== null) {
      stampTranslationFile(dir, "docs/glossary.ja.md");
    }
  }
  return dir;
}

// 1. Valid glossary passes with term counts
{
  const dir = makeFixture();
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.skipped, false);
    assert.deepEqual(report.terms, { english: 6, japanese: 6 });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 2. Missing master skips the check
{
  const dir = makeFixture({ master: null, ja: null });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, true);
    assert.equal(report.skipped, true);
    assert.deepEqual(report.errors, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. Missing Japanese sibling fails
{
  const dir = makeFixture({ ja: null });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Missing Glossary Translation]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. Missing required term fails
{
  const master = DEFAULT_MASTER.replace("| Design | Design | How a requirement is realized. |\n", "");
  const dir = makeFixture({ master });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Missing Required Term]") && e.includes("Design")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. English-only term fails
{
  const master = DEFAULT_MASTER.replace(
    "| OpenSpec | OpenSpec | A spec-driven workflow. |\n",
    "| OpenSpec | OpenSpec | A spec-driven workflow. |\n| Extra | Extra | Only in English. |\n"
  );
  const dir = makeFixture({ master });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => e.includes("[Term Missing in Japanese Glossary]") && e.includes("Extra"))
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. Japanese-only term fails
{
  const ja = DEFAULT_JA.replace(
    "| OpenSpec | OpenSpec | 仕様駆動ワークフロー。 |\n",
    "| OpenSpec | OpenSpec | 仕様駆動ワークフロー。 |\n| Extra | 追加 | 日本語版のみ。 |\n"
  );
  const dir = makeFixture({ ja });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => e.includes("[Term Missing in English Glossary]") && e.includes("Extra"))
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 7. Stale Japanese translation fails
{
  const dir = makeFixture();
  try {
    fs.appendFileSync(path.join(dir, "docs", "glossary.md"), "\nAn edit after stamping.\n");
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Stale Glossary Translation]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 8. Broken relative link fails
{
  const master = DEFAULT_MASTER.replace("issue-rules.md#rules", "missing.md");
  const ja = DEFAULT_JA.replace("issue-rules.md#rules", "missing.md");
  const dir = makeFixture({ master, ja });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Broken Glossary Link]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 9. Broken anchor fails
{
  const master = DEFAULT_MASTER.replace("issue-rules.md#rules", "issue-rules.md#missing");
  const ja = DEFAULT_JA.replace("issue-rules.md#rules", "issue-rules.md#missing");
  const dir = makeFixture({ master, ja });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Broken Glossary Anchor]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 10. External URLs are ignored
{
  const master = DEFAULT_MASTER.replace(
    "A spec-driven workflow.",
    "A spec-driven workflow. See [external](https://example.com/spec)."
  );
  const ja = DEFAULT_JA.replace(
    "仕様駆動ワークフロー。",
    "仕様駆動ワークフロー。[external](https://example.com/spec) を参照。"
  );
  const dir = makeFixture({ master, ja });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 11. Links escaping the target are rejected
{
  const master = DEFAULT_MASTER.replace("issue-rules.md#rules", "../../outside.md");
  const ja = DEFAULT_JA.replace("issue-rules.md#rules", "../../outside.md");
  const dir = makeFixture({ master, ja });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Glossary Link Outside Target]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 12. Term tables only include tables whose header starts with Term ID
{
  const ids = parseTermIds(DEFAULT_MASTER);
  assert.deepEqual(
    [...ids].sort(),
    ["Design", "Issue", "OpenSpec", "Request", "Requirement Specification", "USDM"]
  );
}

// 13. Deprecated localization phrase in active doc fails
{
  const dir = makeFixture({
    master: DEFAULT_MASTER,
    ja: `${DEFAULT_JA}\n英語マスターに対する日本語\n`,
  });
  try {
    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some(
        (e) => e.includes("[Deprecated Terminology]") && e.includes("英語マスター")
      ),
      JSON.stringify(report.errors)
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 14. Deprecated phrase inside inline code or active spec prose
{
  const dir = makeFixture({ master: DEFAULT_MASTER, ja: DEFAULT_JA });
  try {
    fs.mkdirSync(path.join(dir, "openspec", "specs", "sample"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "openspec", "specs", "sample", "spec.md"),
      "Do not write `English master` in prose.\n",
      "utf8"
    );
    const codeOnly = verifyGlossary(dir);
    assert.equal(codeOnly.ok, true, JSON.stringify(codeOnly.errors));

    fs.writeFileSync(
      path.join(dir, "openspec", "specs", "sample", "spec.md"),
      "This uses English master terminology.\n",
      "utf8"
    );
    const proseHit = verifyGlossary(dir);
    assert.equal(proseHit.ok, false);
    assert.ok(
      proseHit.errors.some(
        (e) =>
          e.includes("[Deprecated Terminology]") &&
          e.includes("openspec/specs/sample/spec.md") &&
          e.includes("English master")
      ),
      JSON.stringify(proseHit.errors)
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 15. Recursive scan covers docs/issues (*.md and *.ja.md), root .ja.md, and active changes (excluding archive)
{
  const dir = makeFixture({ master: DEFAULT_MASTER, ja: DEFAULT_JA });
  try {
    fs.mkdirSync(path.join(dir, "docs", "issues"), { recursive: true });
    fs.mkdirSync(path.join(dir, "openspec", "changes", "active-chg"), { recursive: true });
    fs.mkdirSync(path.join(dir, "openspec", "changes", "archive", "old-chg"), { recursive: true });

    fs.writeFileSync(path.join(dir, "README.ja.md"), "英語マスター の旧表記\n", "utf8");
    fs.writeFileSync(
      path.join(dir, "docs", "issues", "ISS-0001-FEATURE.ja.md"),
      "<!-- ai-ddd-translation: source=ISS-0001-FEATURE.md sha256=0000000000000000000000000000000000000000000000000000000000000000 locale=ja -->\n英語マスター\n",
      "utf8"
    );
    fs.writeFileSync(
      path.join(dir, "openspec", "changes", "active-chg", "proposal.md"),
      "Uses English master terminology.\n",
      "utf8"
    );
    fs.writeFileSync(
      path.join(dir, "openspec", "changes", "archive", "old-chg", "proposal.md"),
      "Historical English master and 英語マスター wording.\n",
      "utf8"
    );

    const report = verifyGlossary(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some(
        (e) =>
          e.includes("[Deprecated Terminology]") &&
          e.includes("README.ja.md") &&
          e.includes("英語マスター")
      ),
      JSON.stringify(report.errors)
    );
    assert.ok(
      report.errors.some(
        (e) =>
          e.includes("[Deprecated Terminology]") &&
          e.includes("docs/issues/ISS-0001-FEATURE.ja.md") &&
          e.includes("英語マスター")
      ),
      JSON.stringify(report.errors)
    );
    assert.ok(
      report.errors.some(
        (e) =>
          e.includes("[Deprecated Terminology]") &&
          e.includes("openspec/changes/active-chg/proposal.md") &&
          e.includes("English master")
      ),
      JSON.stringify(report.errors)
    );
    assert.ok(
      !report.errors.some((e) => e.includes("openspec/changes/archive/")),
      `archived change should be excluded: ${JSON.stringify(report.errors)}`
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: glossary reference-integrity verification tests");
