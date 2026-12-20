import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { verifyProject } from "../src/verifier.js";
import { isValidLocale, normalizeLocale, loadProjectConfig } from "../src/config.js";
import * as i18n from "../src/i18n.js";
import { stampTranslationFile, verifyUiCatalogs } from "../src/i18n.js";
import { resolveInitLocale, buildOpenSpecConfig, buildAgentsMd } from "../src/installer.js";
import { promptLocaleOptions } from "../src/cli.js";
import { analyzeTraceability, writeTraceabilityMatrix } from "../src/tracer.js";
import { verifyIntegrationChecklists, verifyTestCaseIds } from "../src/test-spec.js";

function makeFixture(opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-gov-"));
  fs.mkdirSync(path.join(dir, "openspec"), { recursive: true });
  fs.mkdirSync(path.join(dir, "docs", "domain"), { recursive: true });
  fs.writeFileSync(path.join(dir, "openspec", "config.yaml"), "schema: ddd-driven\n");
  fs.writeFileSync(path.join(dir, "docs", "domain", "ubiquitous-language.md"), "# UL\n");
  fs.writeFileSync(path.join(dir, "docs", "domain", "context-map.md"), "# CM\n");
  const locale =
    opts.rawLocale ??
    (opts.baseLocale !== undefined || opts.supportedLocales !== undefined
      ? { base: opts.baseLocale ?? "en", supported: opts.supportedLocales ?? [] }
      : { base: "en", supported: opts.userLocale && opts.userLocale !== "en" ? [opts.userLocale] : [] });
  fs.writeFileSync(
    path.join(dir, "ai-ddd.config.json"),
    JSON.stringify({
      schemaVersion: opts.schemaVersion ?? 2,
      context: { name: "ordering", code: "ORD" },
      locale,
      structure: { maxFilesPerDirectory: opts.maxFiles ?? 15 },
      coverage: { configFile: "c1-coverage.config.json" },
    })
  );
  return dir;
}

function writeFile(dir, rel, content) {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

// 1. Structure rules: valid tactical-pattern x aggregate layout passes
{
  const dir = makeFixture();
  try {
    writeFile(dir, "src/domain/shared/result.ts", "export const ok = true;\n");
    writeFile(
      dir,
      "src/domain/entities/order/order.ts",
      'import { ok } from "../../shared/result.ts";\nexport const x = ok;\n'
    );
    writeFile(
      dir,
      "src/domain/value_objects/order/quantity.ts",
      'import { x } from "../../entities/order/order.ts";\nexport const q = x;\n'
    );
    writeFile(
      dir,
      "src/application/services/order/place_order.ts",
      'import { x } from "../../../domain/entities/order/order.ts";\nexport const y = x;\n'
    );
    writeFile(
      dir,
      "src/infrastructure/mappers/order/order_mapper.ts",
      'import { x } from "../../../domain/entities/order/order.ts";\nexport const m = x;\n'
    );
    writeFile(
      dir,
      "src/infrastructure/drivers/clock/clock_driver.ts",
      'export const now = () => "2026-01-01T00:00:00Z";\n'
    );
    writeFile(
      dir,
      "src/presentation/controllers/order/order_controller.ts",
      'import { y } from "../../../application/services/order/place_order.ts";\nexport const c = y;\n'
    );
    writeFile(dir, "src/presentation/views/order/order_view.ts", "export const v = 1;\n");
    writeFile(dir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order" };\n');
    const report = verifyProject(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 2. Structure rules: loose layer file, loose pattern file, unauthorized pattern folder & aggregate isolation fail
{
  const dir = makeFixture();
  try {
    writeFile(dir, "src/domain/loose.ts", "export const a = 1;\n");
    writeFile(dir, "src/domain/entities/loose.ts", "export const b = 1;\n");
    writeFile(dir, "src/domain/helpers/order/util.ts", "export const h = 1;\n");
    writeFile(dir, "src/domain/entities/customer/customer.ts", "export const c = 1;\n");
    writeFile(
      dir,
      "src/domain/entities/order/order.ts",
      'import { c } from "../customer/customer.ts";\nexport const o = c;\n'
    );
    writeFile(
      dir,
      "src/domain/value_objects/order/quantity.ts",
      'import { c } from "../../entities/customer/customer.ts";\nexport const q = c;\n'
    );
    const report = verifyProject(dir);
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes("[Loose Layer File]") && e.includes("src/domain/loose.ts")));
    assert.ok(
      report.errors.some((e) => e.includes("[Loose Pattern File]") && e.includes("src/domain/entities/loose.ts"))
    );
    assert.ok(
      report.errors.some(
        (e) => e.includes("[Unauthorized Pattern Folder]") && e.includes("'helpers'") && e.includes("entities, value_objects, services, repositories, shared")
      )
    );
    assert.ok(
      report.errors.some(
        (e) =>
          e.includes("[Aggregate Isolation Violation]") &&
          e.includes("domain/entities/order/") &&
          e.includes("domain/entities/customer/")
      )
    );
    assert.ok(
      report.errors.some(
        (e) =>
          e.includes("[Aggregate Isolation Violation]") &&
          e.includes("domain/value_objects/order/") &&
          e.includes("domain/entities/customer/")
      )
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. Structure rules: module declaration files allowed at layer and pattern roots; directory size warning does not fail
{
  const dir = makeFixture({ maxFiles: 3 });
  try {
    writeFile(dir, "src/domain/mod.rs", "pub mod shared;\n");
    writeFile(dir, "src/domain/entities/mod.rs", "pub mod order;\n");
    writeFile(dir, "src/domain/entities/order/mod.rs", "pub mod order;\n");
    writeFile(dir, "src/domain/shared/a.rs", "pub fn a() {}\n");
    writeFile(dir, "src/domain/shared/b.rs", "pub fn b() {}\n");
    writeFile(dir, "src/domain/shared/c.rs", "pub fn c() {}\n");
    writeFile(dir, "src/domain/shared/d.rs", "pub fn d() {}\n");
    const report = verifyProject(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.ok(
      report.warnings.some((w) => w.includes("[Directory Size Warning]") && w.includes("src/domain/shared"))
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance structure verification tests");

// 4. Localization: missing translation, stale translation, stamp fix, orphan translation, UI catalog mismatch
{
  const dir = makeFixture({ userLocale: "ja" });
  try {
    writeFile(dir, "src/domain/shared/result.ts", "export const ok = true;\n");
    writeFile(dir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order", submit: "Go" };\n');
    writeFile(dir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文" };\n');
    writeFile(
      dir,
      "docs/domain/orphan.ja.md",
      "<!-- ai-ddd-translation: source=orphan.md sha256=" + "0".repeat(64) + " locale=ja -->\n# orphan\n"
    );

    const r1 = verifyProject(dir);
    assert.equal(r1.ok, false);
    assert.ok(r1.errors.some((e) => e.includes("[Missing Translation]") && e.includes("ubiquitous-language.ja.md")));
    assert.ok(r1.errors.some((e) => e.includes("[Orphan Translation]") && e.includes("orphan.ja.md")));
    assert.ok(r1.errors.some((e) => e.includes("[I18n Catalog Mismatch]") && e.includes("submit")));

    // Fix missing translations, stamp them, fix UI catalog
    fs.rmSync(path.join(dir, "docs/domain/orphan.ja.md"));
    writeFile(dir, "docs/domain/ubiquitous-language.ja.md", "# UL (JA)\n");
    writeFile(dir, "docs/domain/context-map.ja.md", "# CM (JA)\n");
    stampTranslationFile(dir, "docs/domain/ubiquitous-language.ja.md");
    stampTranslationFile(dir, "docs/domain/context-map.ja.md");
    writeFile(dir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文", submit: "送信" };\n');
    stampTranslationFile(dir, "src/presentation/i18n/ja.ts");

    const r2 = verifyProject(dir);
    assert.equal(r2.ok, true, JSON.stringify(r2.errors));

    // Edit master without re-stamping -> stale translation detected
    writeFile(dir, "docs/domain/ubiquitous-language.md", "# UL updated\n");
    const r3 = verifyProject(dir);
    assert.equal(r3.ok, false);
    assert.ok(r3.errors.some((e) => e.includes("[Stale Translation]") && e.includes("ubiquitous-language.ja.md")));

    // Re-stamp -> passes again
    stampTranslationFile(dir, "docs/domain/ubiquitous-language.ja.md");
    const r4 = verifyProject(dir);
    assert.equal(r4.ok, true, JSON.stringify(r4.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance localization & i18n catalog verification tests");

// 4b. UI catalogs are detected both directly under presentation/i18n/ and in <resource>/ subfolders
{
  const dir = makeFixture();
  try {
    writeFile(dir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order" };\n');
    writeFile(dir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文" };\n');
    stampTranslationFile(dir, "src/presentation/i18n/ja.ts");
    writeFile(
      dir,
      "src/presentation/i18n/order/en.ts",
      'export const en = { title: "Order", submit: "Go" };\n'
    );
    writeFile(
      dir,
      "src/presentation/i18n/order/ja.ts",
      'export const ja = { title: "注文", submit: "送信" };\n'
    );
    stampTranslationFile(dir, "src/presentation/i18n/order/ja.ts");
    assert.deepEqual(verifyUiCatalogs(dir, "ja"), []);

    // Mismatch inside the resource subfolder catalog is reported
    writeFile(
      dir,
      "src/presentation/i18n/order/ja.ts",
      'export const ja = { title: "注文" };\n'
    );
    const errs = verifyUiCatalogs(dir, "ja");
    assert.ok(errs.some((e) => e.includes("[I18n Catalog Mismatch]") && e.includes("order/ja.ts") && e.includes("submit")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance presentation/i18n resource-subfolder catalog tests");

// 5. Gradual migration & schema version warning: v1 warns and passes (exit 0), v2 errors (exit 1)
{
  const v1Dir = makeFixture({ schemaVersion: 1 });
  try {
    writeFile(v1Dir, "openspec/schemas/ddd-driven/schema.yaml", "name: ddd-driven\nversion: 1\n");
    writeFile(v1Dir, "src/domain/loose.ts", "export const a = 1;\n");
    const rV1 = verifyProject(v1Dir);
    assert.equal(rV1.ok, true, JSON.stringify(rV1.errors));
    assert.ok(rV1.warnings.some((w) => w.includes("[Outdated Schema]") && w.includes("version 1")));
    assert.ok(rV1.warnings.some((w) => w.includes("[Loose Layer File]")));

    // Upgrade config to schemaVersion 2 -> same loose file becomes error
    writeFile(
      v1Dir,
      "ai-ddd.config.json",
      JSON.stringify({ schemaVersion: 2, context: { name: "ordering", code: "ORD" }, locale: { base: "en", supported: [] } })
    );
    const rV2 = verifyProject(v1Dir);
    assert.equal(rV2.ok, false);
    assert.ok(rV2.errors.some((e) => e.includes("[Loose Layer File]")));
  } finally {
    fs.rmSync(v1Dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance gradual migration & schema version warning tests");

// 6. Traceability: IDs, missing/duplicate IDs, uncovered SCN, unimplemented REQ, missing test, orphan ref, matrix generation
{
  const dir = makeFixture();
  try {
    writeFile(dir, "src/domain/shared/result.ts", "export const ok = true;\n");
    writeFile(
      dir,
      "openspec/specs/ordering/order/spec.md",
      `# Spec
### Requirement: Place order without ID
The system SHALL x.
#### Scenario: Missing scenario ID
- **WHEN** x
- **THEN** y
### Requirement: REQ-ORD-001 Place order
The system SHALL place.
#### Scenario: SCN-ORD-001-01 Valid order
- **WHEN** valid
- **THEN** placed
#### Scenario: SCN-ORD-001-01 Duplicate scenario
- **WHEN** dup
- **THEN** dup
`
    );
    writeFile(
      dir,
      "docs/testing/unit/domain/order.md",
      "| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| `UT-ORD-001` | Order | BVA | valid | ok | `REQ-ORD-001`, `SCN-ORD-001-01` | `tests/unit/domain.test.mjs` |\n| `UT-ORD-002` | Order | BVA | bad | err | `REQ-ORD-001` | `tests/unit/domain.test.mjs` |\n"
    );
    writeFile(
      dir,
      "tests/unit/domain.test.mjs",
      'import test from "node:test";\ntest("UT-ORD-001 valid", () => {});\ntest("UT-ORD-099 orphan", () => {});\n'
    );

    const bad = analyzeTraceability(dir);
    assert.equal(bad.ok, false);
    assert.ok(bad.errors.some((e) => e.includes("[Missing Requirement ID]")));
    assert.ok(bad.errors.some((e) => e.includes("[Missing Scenario ID]")));
    assert.ok(bad.errors.some((e) => e.includes("[Duplicate Scenario ID]") && e.includes("SCN-ORD-001-01")));
    assert.ok(bad.errors.some((e) => e.includes("[Unimplemented Requirement]") && e.includes("REQ-ORD-001")));
    assert.ok(bad.errors.some((e) => e.includes("[Uncovered Scenario]") && e.includes("SCN-ORD-001-01")));
    assert.ok(bad.errors.some((e) => e.includes("[Missing Automated Test]") && e.includes("UT-ORD-002")));
    assert.ok(bad.errors.some((e) => e.includes("[Orphan Test Case Reference]") && e.includes("UT-ORD-099")));

    // Fix all gaps
    writeFile(
      dir,
      "openspec/specs/ordering/order/spec.md",
      `# Spec
### Requirement: REQ-ORD-001 Place order
The system SHALL place.
#### Scenario: SCN-ORD-001-01 Valid order
- **WHEN** valid
- **THEN** placed
`
    );
    writeFile(
      dir,
      "src/application/services/order/place_order.ts",
      "// @implements REQ-ORD-001\nexport function placeOrder() {}\n"
    );
    writeFile(
      dir,
      "docs/testing/integration/order.md",
      "| ID | Title | Traces (SCN) | Technique | Preconditions (GIVEN) | Steps (WHEN) | Expected (THEN) | Priority | Automated Test |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| `IT-ORD-001` | Place | `SCN-ORD-001-01` | Scenario E2E | valid | submit | saved | P1 | `scripts/test-integration.sh` |\n"
    );
    writeFile(
      dir,
      "tests/unit/domain.test.mjs",
      'import test from "node:test";\ntest("UT-ORD-001 valid", () => {});\ntest("UT-ORD-002 bad", () => {});\n'
    );
    writeFile(dir, "scripts/test-integration.sh", "#!/usr/bin/env bash\n# IT-ORD-001\n");

    const good = analyzeTraceability(dir);
    assert.equal(good.ok, true, JSON.stringify(good.errors));
    const matrixPath = writeTraceabilityMatrix(dir, good);
    const matrixText = fs.readFileSync(matrixPath, "utf8");
    assert.match(matrixText, /generated by ai-ddd trace; do not edit/);
    assert.match(matrixText, /REQ-ORD-001.*SCN-ORD-001-01.*UT-ORD-001.*IT-ORD-001/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance traceability analysis & matrix tests");

// 7. Test specification checklist & 4-language test case ID enforcement
{
  const dir = makeFixture();
  try {
    // Incomplete checklist (missing N/A or IT IDs for External dependency failure & missing Locale row)
    writeFile(
      dir,
      "docs/testing/integration/order.md",
      `# Integration Test Spec
| Category | Case IDs | N/A Reason |
| :--- | :--- | :--- |
| Input boundary & invalid values | \`IT-ORD-002\` | |
| Invalid state transition | \`IT-ORD-003\` | |
| External dependency failure | | |
| Persistence / storage failure | \`IT-ORD-004\` | |
| Duplicate / concurrent conflict | | Single-writer local KV |
| Target not found | \`IT-ORD-005\` | |
`
    );
    const clBad = verifyIntegrationChecklists(dir);
    assert.ok(clBad.some((e) => e.includes("External dependency failure")));
    assert.ok(clBad.some((e) => e.includes("Locale-specific rendering")));

    // Complete checklist passes
    writeFile(
      dir,
      "docs/testing/integration/order.md",
      `# Integration Test Spec
| Category | Case IDs | N/A Reason |
| :--- | :--- | :--- |
| Input boundary & invalid values | \`IT-ORD-002\` | |
| Invalid state transition | \`IT-ORD-003\` | |
| External dependency failure | \`IT-ORD-006\` | |
| Persistence / storage failure | \`IT-ORD-004\` | |
| Duplicate / concurrent conflict | | Single-writer local KV |
| Target not found | \`IT-ORD-005\` | |
| Locale-specific rendering | \`IT-ORD-007\` | |
`
    );
    assert.deepEqual(verifyIntegrationChecklists(dir), []);

    // 4-language test ID detection (positive and negative)
    writeFile(
      dir,
      "tests/unit/domain.test.mjs",
      'test("UT-ORD-001 valid", () => {});\ntest("coverage only without id", () => {});\n'
    );
    writeFile(
      dir,
      "tests/unit/test_order.py",
      'def test_ut_ord_002_ok():\n    pass\ndef test_missing_id():\n    pass\n'
    );
    writeFile(
      dir,
      "internal/domain/order/order_test.go",
      'package order\nfunc TestUT_ORD_003(t *testing.T) {}\nfunc TestNoId(t *testing.T) {}\n'
    );
    writeFile(
      dir,
      "tests/order_test.rs",
      '#[test]\n/// UT-ORD-004\nfn valid_case() {}\n#[test]\nfn bare_case() {}\n'
    );

    const idErrs = verifyTestCaseIds(dir);
    assert.equal(idErrs.length, 4, JSON.stringify(idErrs));
    assert.ok(idErrs.some((e) => e.includes("coverage only without id")));
    assert.ok(idErrs.some((e) => e.includes("test_missing_id")));
    assert.ok(idErrs.some((e) => e.includes("TestNoId")));
    assert.ok(idErrs.some((e) => e.includes("bare_case")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance test-spec checklist & 4-language test ID tests");

// 8. Localization: translation header locale must match path locale & base UI catalog required
{
  const dir = makeFixture({ baseLocale: "en", supportedLocales: ["ja"] });
  try {
    writeFile(dir, "docs/domain/ubiquitous-language.ja.md", "# UL (JA)\n");
    writeFile(dir, "docs/domain/context-map.ja.md", "# CM (JA)\n");
    stampTranslationFile(dir, "docs/domain/ubiquitous-language.ja.md");
    stampTranslationFile(dir, "docs/domain/context-map.ja.md");
    const ulPath = path.join(dir, "docs/domain/ubiquitous-language.ja.md");
    const ul = fs.readFileSync(ulPath, "utf8").replace("locale=ja", "locale=en");
    fs.writeFileSync(ulPath, ul);
    writeFile(dir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文" };\n');

    const r = verifyProject(dir);
    assert.equal(r.ok, false);
    assert.ok(
      r.errors.some((e) => e.includes("[Translation Locale Mismatch]") && e.includes("ubiquitous-language.ja.md"))
    );
    assert.ok(r.errors.some((e) => e.includes("[Missing UI Catalog]") && e.includes("base 'en' catalog is required")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance translation locale & UI catalog base checks");

// 8b. Localization: multi-supported, non-English base, redundant base translation, and legacy config
{
  // Multi-supported locales
  const multiDir = makeFixture({ baseLocale: "en", supportedLocales: ["ja", "fr"] });
  try {
    writeFile(multiDir, "src/domain/shared/result.ts", "export const ok = true;\n");
    writeFile(multiDir, "docs/domain/ubiquitous-language.ja.md", "# UL JA\n");
    writeFile(multiDir, "docs/domain/context-map.ja.md", "# CM JA\n");
    stampTranslationFile(multiDir, "docs/domain/ubiquitous-language.ja.md");
    stampTranslationFile(multiDir, "docs/domain/context-map.ja.md");
    writeFile(multiDir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order" };\n');
    writeFile(multiDir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文" };\n');

    const rMiss = verifyProject(multiDir);
    assert.equal(rMiss.ok, false);
    assert.ok(rMiss.errors.some((e) => e.includes("[Missing Translation]") && e.includes("ubiquitous-language.fr.md")));
    assert.ok(rMiss.errors.some((e) => e.includes("[Missing UI Catalog]") && e.includes("supported locale 'fr'")));

    writeFile(multiDir, "docs/domain/ubiquitous-language.fr.md", "# UL FR\n");
    writeFile(multiDir, "docs/domain/context-map.fr.md", "# CM FR\n");
    stampTranslationFile(multiDir, "docs/domain/ubiquitous-language.fr.md");
    stampTranslationFile(multiDir, "docs/domain/context-map.fr.md");
    writeFile(multiDir, "src/presentation/i18n/fr.ts", 'export const fr = { title: "Commande" };\n');
    stampTranslationFile(multiDir, "src/presentation/i18n/ja.ts");
    stampTranslationFile(multiDir, "src/presentation/i18n/fr.ts");

    const rOk = verifyProject(multiDir);
    assert.equal(rOk.ok, true, JSON.stringify(rOk.errors));

    // Redundant base-locale derived files are rejected
    writeFile(multiDir, "docs/domain/ubiquitous-language.en.md", "# redundant\n");
    writeFile(multiDir, "openspec/changes/chg/proposal.md", "# Proposal\n");
    writeFile(multiDir, "openspec/changes/chg/i18n/en/proposal.md", "# redundant\n");
    writeFile(multiDir, "openspec/changes/chg/i18n/ja/proposal.md", "# JA\n");
    writeFile(multiDir, "openspec/changes/chg/i18n/fr/proposal.md", "# FR\n");
    stampTranslationFile(multiDir, "openspec/changes/chg/i18n/ja/proposal.md");
    stampTranslationFile(multiDir, "openspec/changes/chg/i18n/fr/proposal.md");
    const rRedundant = verifyProject(multiDir);
    assert.equal(rRedundant.ok, false);
    assert.ok(
      rRedundant.errors.some((e) => e.includes("[Redundant Base Translation]") && e.includes("ubiquitous-language.en.md"))
    );
    assert.ok(
      rRedundant.errors.some((e) => e.includes("[Redundant Base Translation]") && e.includes("i18n/en/proposal.md"))
    );
  } finally {
    fs.rmSync(multiDir, { recursive: true, force: true });
  }

  // Non-English base locale (ja base + en supported)
  const jaBaseDir = makeFixture({ baseLocale: "ja", supportedLocales: ["en"] });
  try {
    writeFile(jaBaseDir, "src/domain/shared/result.ts", "export const ok = true;\n");
    writeFile(jaBaseDir, "docs/domain/ubiquitous-language.en.md", "# UL EN\n");
    writeFile(jaBaseDir, "docs/domain/context-map.en.md", "# CM EN\n");
    stampTranslationFile(jaBaseDir, "docs/domain/ubiquitous-language.en.md");
    stampTranslationFile(jaBaseDir, "docs/domain/context-map.en.md");
    writeFile(jaBaseDir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order" };\n');
    const rNoBase = verifyProject(jaBaseDir);
    assert.equal(rNoBase.ok, false);
    assert.ok(rNoBase.errors.some((e) => e.includes("[Missing UI Catalog]") && e.includes("base 'ja' catalog is required")));

    writeFile(jaBaseDir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文", submit: "確定" };\n');
    const rMismatch = verifyProject(jaBaseDir);
    assert.equal(rMismatch.ok, false);
    assert.ok(rMismatch.errors.some((e) => e.includes("[I18n Catalog Mismatch]") && e.includes("present in 'ja' catalog")));

    writeFile(jaBaseDir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order", submit: "Submit" };\n');
    stampTranslationFile(jaBaseDir, "src/presentation/i18n/en.ts");
    const rOk = verifyProject(jaBaseDir);
    assert.equal(rOk.ok, true, JSON.stringify(rOk.errors));
  } finally {
    fs.rmSync(jaBaseDir, { recursive: true, force: true });
  }

  // Legacy { master, user } config auto-conversion
  const legacyDir = makeFixture({ rawLocale: { master: "en", user: "ja" } });
  try {
    writeFile(legacyDir, "src/domain/shared/result.ts", "export const ok = true;\n");
    writeFile(legacyDir, "docs/domain/ubiquitous-language.ja.md", "# UL JA\n");
    writeFile(legacyDir, "docs/domain/context-map.ja.md", "# CM JA\n");
    stampTranslationFile(legacyDir, "docs/domain/ubiquitous-language.ja.md");
    stampTranslationFile(legacyDir, "docs/domain/context-map.ja.md");
    writeFile(legacyDir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order" };\n');
    writeFile(legacyDir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文" };\n');
    stampTranslationFile(legacyDir, "src/presentation/i18n/ja.ts");
    const rLegacy = verifyProject(legacyDir);
    assert.equal(rLegacy.ok, true, JSON.stringify(rLegacy.errors));
  } finally {
    fs.rmSync(legacyDir, { recursive: true, force: true });
  }
}

console.log("PASS: governance multi-supported, non-English base, redundant base, and legacy config checks");

// 8c. Review follow-ups: catalog hash lock, unsupported-locale warnings, alias removal, resolveInitLocale, interactive re-prompting
{
  assert.equal("resolveMasterForTranslation" in i18n, false, "resolveMasterForTranslation alias must be removed");

  const dir = makeFixture({ baseLocale: "en", supportedLocales: ["ja"] });
  try {
    writeFile(dir, "src/domain/shared/result.ts", "export const ok = true;\n");
    writeFile(dir, "docs/domain/ubiquitous-language.ja.md", "# UL JA\n");
    writeFile(dir, "docs/domain/context-map.ja.md", "# CM JA\n");
    stampTranslationFile(dir, "docs/domain/ubiquitous-language.ja.md");
    stampTranslationFile(dir, "docs/domain/context-map.ja.md");
    writeFile(dir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order" };\n');
    writeFile(dir, "src/presentation/i18n/ja.ts", 'export const ja = { title: "注文" };\n');

    // Missing translations.lock.json
    const rNoLock = verifyProject(dir);
    assert.equal(rNoLock.ok, false);
    assert.ok(rNoLock.errors.some((e) => e.includes("[Missing Catalog Hash]") && e.includes("ja.ts")));

    // Stamping base catalog is rejected
    assert.throws(() => stampTranslationFile(dir, "src/presentation/i18n/en.ts"), /Cannot stamp base/);

    // Stamp derived catalog -> passes
    const stamped = stampTranslationFile(dir, "src/presentation/i18n/ja.ts");
    assert.equal(stamped.kind, "catalog");
    assert.equal(verifyProject(dir).ok, true);

    // Edit base catalog without re-stamping -> stale catalog error
    writeFile(dir, "src/presentation/i18n/en.ts", 'export const en = { title: "Order v2" };\n');
    const rStale = verifyProject(dir);
    assert.equal(rStale.ok, false);
    assert.ok(rStale.errors.some((e) => e.includes("[Stale Catalog Translation]") && e.includes("ja.ts")));

    // Re-stamp -> passes again
    stampTranslationFile(dir, "src/presentation/i18n/ja.ts");
    assert.equal(verifyProject(dir).ok, true);

    // Source mismatch and invalid JSON lock
    const lockPath = path.join(dir, "src/presentation/i18n/translations.lock.json");
    writeFile(dir, "src/presentation/i18n/translations.lock.json", JSON.stringify({ ja: { source: "wrong.ts", sha256: "0".repeat(64) } }));
    const rSrcMismatch = verifyProject(dir);
    assert.equal(rSrcMismatch.ok, false);
    assert.ok(rSrcMismatch.errors.some((e) => e.includes("[Catalog Hash Source Mismatch]")));

    fs.writeFileSync(lockPath, "{not-json");
    const rInvalid = verifyProject(dir);
    assert.equal(rInvalid.ok, false);
    assert.ok(rInvalid.errors.some((e) => e.includes("[Invalid Catalog Lock]")));

    // Restore valid lock, then add unsupported-locale doc & catalog (non-blocking warnings)
    fs.rmSync(lockPath);
    stampTranslationFile(dir, "src/presentation/i18n/ja.ts");
    writeFile(dir, "docs/domain/ubiquitous-language.fr.md", "# UL FR\n");
    stampTranslationFile(dir, "docs/domain/ubiquitous-language.fr.md");
    writeFile(dir, "src/presentation/i18n/fr.ts", 'export const fr = { title: "Commande" };\n');
    stampTranslationFile(dir, "src/presentation/i18n/fr.ts");
    const rWarn = verifyProject(dir);
    assert.equal(rWarn.ok, true, JSON.stringify(rWarn.errors));
    assert.ok(rWarn.warnings.some((w) => w.includes("[Unsupported Translation Locale]") && w.includes("ubiquitous-language.fr.md")));
    assert.ok(rWarn.warnings.some((w) => w.includes("[Unsupported Translation Locale]") && w.includes("fr.ts")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // Unified resolveInitLocale helper rejects conflicting/empty arguments everywhere
  assert.deepEqual(resolveInitLocale({}), { base: "en", supported: [] });
  assert.deepEqual(resolveInitLocale({ locale: "ja" }), { base: "en", supported: ["ja"] });
  assert.throws(() => resolveInitLocale({ baseLocale: "en", locale: "ja" }), /Cannot combine/);
  assert.throws(() => resolveInitLocale({ baseLocale: "" }), /Invalid BCP 47/);
  assert.throws(
    () => buildOpenSpecConfig({ projectName: "p", contextName: "c", contextCode: "CTX", lang: "ts", dist: "docker", baseLocale: "en", locale: "ja" }),
    /Cannot combine/
  );
  assert.throws(
    () => buildAgentsMd({ projectName: "p", contextName: "c", baseLocale: "en", locale: "ja" }),
    /Cannot combine/
  );

  // Interactive prompt re-prompt loop
  const answers = ["bad_tag!", "ja", "en,", "ja", "invalid!", "en,pt-BR"];
  let idx = 0;
  const promptWarnings = [];
  const prompted = await promptLocaleOptions(async () => answers[idx++], {
    warn: (m) => promptWarnings.push(m),
  });
  assert.deepEqual(prompted, { baseLocale: "ja", supportedLocales: ["en", "pt-BR"] });
  assert.equal(promptWarnings.length, 4, JSON.stringify(promptWarnings));

  const noneAnswers = ["", "none"];
  let noneIdx = 0;
  const promptedNone = await promptLocaleOptions(async () => noneAnswers[noneIdx++], { warn: () => {} });
  assert.deepEqual(promptedNone, { baseLocale: "en", supportedLocales: [] });
}

console.log("PASS: governance catalog hash lock, unsupported warnings, installer helper, and prompt re-prompt tests");

// 8d. PR #32 review follow-up: BCP 47 extension tags via Intl.getCanonicalLocales and strict malformed locale config rejection
{
  for (const tag of [
    "en-US-u-ca-gregory",
    "en-us-u-ca-gregory",
    "de-DE-u-co-phonebk",
    "ja-JP-u-ca-japanese",
    "en-t-ja",
    "en-x-private",
  ]) {
    assert.equal(isValidLocale(tag), true, `Expected valid BCP 47 tag: ${tag}`);
  }
  assert.equal(normalizeLocale("en-us-u-ca-gregory"), "en-US-u-ca-gregory");
  for (const bad of ["invalid_locale!", "en_US", "en--US", "x-private", "", " en "]) {
    assert.equal(isValidLocale(bad), false, `Expected invalid BCP 47 tag: ${bad}`);
  }

  for (const badLocale of [
    { supported: "ja" },
    { base: "en", supported: "ja" },
    { base: "en", supported: [123] },
    {},
    { unknown: "ja" },
    { base: "en", master: "en" },
    "ja",
    { master: "", user: "ja" },
  ]) {
    const dir = makeFixture({ rawLocale: badLocale });
    try {
      const loaded = loadProjectConfig(dir);
      assert.ok(loaded.error, `Expected loadProjectConfig error for ${JSON.stringify(badLocale)}`);
      const report = verifyProject(dir);
      assert.equal(report.ok, false, `Expected verifyProject failure for ${JSON.stringify(badLocale)}`);
      assert.ok(
        report.errors.some((e) => e.includes("Invalid ai-ddd.config.json")),
        `Expected invalid config error for ${JSON.stringify(badLocale)}: ${JSON.stringify(report.errors)}`
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  for (const [rawLocale, expected] of [
    [{ master: "en", user: "ja" }, { base: "en", supported: ["ja"] }],
    [{ user: "ja" }, { base: "en", supported: ["ja"] }],
  ]) {
    const dir = makeFixture({ rawLocale });
    try {
      const loaded = loadProjectConfig(dir);
      assert.equal(loaded.error, null, loaded.error);
      assert.deepEqual(loaded.config.locale, expected);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  // Omitted locale (v1 config without locale property) defaults cleanly
  const noLocaleDir = makeFixture({ schemaVersion: 1 });
  try {
    const cfgPath = path.join(noLocaleDir, "ai-ddd.config.json");
    const raw = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    delete raw.locale;
    fs.writeFileSync(cfgPath, JSON.stringify(raw));
    const loaded = loadProjectConfig(noLocaleDir);
    assert.equal(loaded.error, null, loaded.error);
    assert.deepEqual(loaded.config.locale, { base: "en", supported: [] });
  } finally {
    fs.rmSync(noLocaleDir, { recursive: true, force: true });
  }
}

console.log("PASS: governance BCP 47 extension tag and strict locale config validation tests");

// 9. Traceability: requirement context code and scenario parent prefix are enforced
{
  const dir = makeFixture();
  try {
    writeFile(
      dir,
      "openspec/specs/ordering/order/spec.md",
      `# Spec
### Requirement: REQ-XYZ-001 Wrong context
The system SHALL x.
#### Scenario: SCN-ORD-001-01 Wrong parent
- **WHEN** x
- **THEN** y
`
    );
    const res = analyzeTraceability(dir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("[Context Code Mismatch]") && e.includes("REQ-XYZ-001")));
    assert.ok(res.errors.some((e) => e.includes("[Scenario Parent Mismatch]") && e.includes("SCN-ORD-001-01")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance traceability context-code & scenario-parent checks");

// 10. Test-spec: integration abnormal-path checklist requires IT-* case IDs (not UT-*)
{
  const dir = makeFixture();
  try {
    writeFile(
      dir,
      "docs/testing/integration/order.md",
      `# Integration Test Spec
| Category | Case IDs | N/A Reason |
| :--- | :--- | :--- |
| Input boundary & invalid values | \`UT-ORD-002\` | |
| Invalid state transition | \`IT-ORD-003\` | |
| External dependency failure | \`IT-ORD-006\` | |
| Persistence / storage failure | \`IT-ORD-004\` | |
| Duplicate / concurrent conflict | | Single-writer local KV |
| Target not found | \`IT-ORD-005\` | |
| Locale-specific rendering | \`IT-ORD-007\` | |
`
    );
    const errs = verifyIntegrationChecklists(dir);
    assert.equal(errs.length, 1, JSON.stringify(errs));
    assert.ok(errs[0].includes("Input boundary") && errs[0].includes("requires IT-* case IDs"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance integration checklist IT-only case ID checks");

// 11. Aggregate isolation across tactical-pattern folders is enforced for all 4 languages
{
  const dir = makeFixture();
  try {
    // TypeScript: same aggregate across patterns is allowed
    writeFile(
      dir,
      "src/domain/value_objects/order/quantity.ts",
      'import { x } from "../../entities/order/order.ts";\nexport const q = x;\n'
    );
    writeFile(
      dir,
      "src/domain/entities/order/order.ts",
      'import { q } from "../../value_objects/order/quantity.ts";\nexport const o = q;\n'
    );
    // Python: cross-aggregate absolute import is a violation
    writeFile(
      dir,
      "src/domain/entities/order/order.py",
      "from src.domain.entities.customer.customer import Customer\nexport = Customer\n"
    );
    // Python: same aggregate across patterns is allowed
    writeFile(
      dir,
      "src/domain/value_objects/order/money.py",
      "from src.domain.entities.order.order import Order\n"
    );
    // Go: cross-aggregate import across pattern folders is a violation
    writeFile(
      dir,
      "internal/domain/entities/order/order.go",
      'package order\nimport "example.com/x/internal/domain/repositories/customer"\nvar _ = customer.New\n'
    );
    // Rust: cross-aggregate use across pattern folders is a violation
    writeFile(
      dir,
      "src/domain/entities/order/order.rs",
      "use crate::domain::value_objects::customer::CustomerId;\npub struct Order;\n"
    );

    const report = verifyProject(dir);
    assert.equal(report.ok, false);
    const isolation = report.errors.filter((e) => e.includes("[Aggregate Isolation Violation]"));
    assert.ok(
      isolation.some(
        (e) =>
          e.includes("src/domain/entities/order/order.py") &&
          e.includes("domain/entities/order/") &&
          e.includes("domain/entities/customer/")
      ),
      JSON.stringify(isolation)
    );
    assert.ok(
      isolation.some(
        (e) =>
          e.includes("internal/domain/entities/order/order.go") &&
          e.includes("domain/entities/order/") &&
          e.includes("domain/repositories/customer/")
      ),
      JSON.stringify(isolation)
    );
    assert.ok(
      isolation.some(
        (e) =>
          e.includes("src/domain/entities/order/order.rs") &&
          e.includes("domain/entities/order/") &&
          e.includes("domain/value_objects/customer/")
      ),
      JSON.stringify(isolation)
    );
    assert.equal(isolation.length, 3, JSON.stringify(isolation));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance multi-language aggregate isolation tests");

// 12. DDD model integrity: aggregate/VO encapsulation, event lifecycle, and UL term mismatch
{
  const dir = makeFixture();
  try {
    writeFile(
      dir,
      "docs/domain/ubiquitous-language.md",
      "# UL\n| Term | Meaning |\n| :--- | :--- |\n| `Order` | order |\n| `Ghost` | missing term |\n"
    );
    writeFile(
      dir,
      "internal/domain/entities/order/order.go",
      "package order\ntype Order struct {\n    Status string\n}\n"
    );
    writeFile(
      dir,
      "internal/domain/entities/order/event.go",
      "package order\ntype OrderConfirmedEvent struct{}\n"
    );
    const report = verifyProject(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some((e) => e.includes("[Model Integrity]") && e.includes("exposes exported field 'Status'")),
      JSON.stringify(report.errors)
    );
    assert.ok(
      report.errors.some((e) => e.includes("[Model Integrity]") && e.includes("no pull/clear + dispatch")),
      JSON.stringify(report.errors)
    );
    assert.ok(
      report.errors.some((e) => e.includes("[Model Integrity]") && e.includes("'Ghost'")),
      JSON.stringify(report.errors)
    );

    // Fix: unexported fields + accessor, pull/clear + publisher, and the missing UL term in code
    writeFile(
      dir,
      "internal/domain/entities/order/order.go",
      "package order\ntype Order struct {\n    status string\n}\nfunc (o Order) Status() string { return o.status }\nfunc (o Order) PullEvents() {}\nfunc (o Order) ClearEvents() {}\n"
    );
    writeFile(
      dir,
      "internal/application/services/order/publish.go",
      "package ordersvc\n// DomainEventPublisher publishes pulled events.\ntype DomainEventPublisher interface { Publish() }\n"
    );
    writeFile(dir, "internal/domain/entities/order/ghost.go", "package order\nconst Ghost = 1\n");
    const fixed = verifyProject(dir);
    assert.equal(fixed.ok, true, JSON.stringify(fixed.errors));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance DDD model-integrity checks");

// 13. Model-integrity checks can be disabled via ai-ddd.config.json
{
  const dir = makeFixture();
  try {
    writeFile(
      dir,
      "ai-ddd.config.json",
      JSON.stringify({
        schemaVersion: 2,
        context: { name: "ordering", code: "ORD" },
        locale: { base: "en", supported: [] },
        modelIntegrity: { enabled: false },
        traceability: { scenarioUseCase: false },
      })
    );
    writeFile(
      dir,
      "internal/domain/entities/order/order.go",
      "package order\ntype Order struct {\n    Status string\n}\n"
    );
    const report = verifyProject(dir);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.ok(!report.errors.some((e) => e.includes("[Model Integrity]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance model-integrity disable configuration");

// 14. Scenario ↔ UseCase 1-to-1: a UT case may reference only one Scenario
{
  const dir = makeFixture();
  try {
    writeFile(
      dir,
      "openspec/specs/ordering/order/spec.md",
      `# Spec
### Requirement: REQ-ORD-001 Place order
The system SHALL place.
#### Scenario: SCN-ORD-001-01 Valid order
- **WHEN** valid
- **THEN** placed
#### Scenario: SCN-ORD-001-02 Invalid order
- **WHEN** invalid
- **THEN** rejected
#### Scenario: SCN-ORD-001-03 Uncovered order
- **WHEN** uncovered
- **THEN** no test
`
    );
    writeFile(
      dir,
      "docs/testing/unit/application/order.md",
      "| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| `UT-ORD-001` | UseCase | BVA | both | ok | `REQ-ORD-001`, `SCN-ORD-001-01`, `SCN-ORD-001-02` | `tests/unit/application.test.mjs` |\n"
    );
    writeFile(
      dir,
      "src/application/services/order/place_order.ts",
      "// @implements REQ-ORD-001\nexport function placeOrder() {}\n"
    );
    writeFile(dir, "tests/unit/application.test.mjs", 'test("UT-ORD-001 both", () => {});\n');
    writeFile(
      dir,
      "docs/testing/integration/order.md",
      "| ID | Title | Traces (SCN) | Technique | Preconditions | Steps | Expected | Priority | Automated Test |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| `IT-ORD-001` | Valid | `SCN-ORD-001-01` | E2E | x | y | z | P1 | `scripts/test-integration.sh` |\n| `IT-ORD-002` | Invalid | `SCN-ORD-001-02` | E2E | x | y | z | P1 | `scripts/test-integration.sh` |\n"
    );
    writeFile(dir, "scripts/test-integration.sh", "#!/usr/bin/env bash\n# IT-ORD-001 IT-ORD-002\n");
    const report = analyzeTraceability(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.errors.some(
        (e) => e.includes("[Scenario/UseCase Mismatch]") && e.includes("UT-ORD-001") && e.includes("2 Scenarios")
      ),
      JSON.stringify(report.errors)
    );
    assert.ok(
      report.errors.some(
        (e) => e.includes("[Scenario/UseCase Mismatch]") && e.includes("SCN-ORD-001-03") && e.includes("no UT-*")
      ),
      JSON.stringify(report.errors)
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance Scenario/UseCase 1-to-1 checks");

// Docs-only verification profile
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-docs-"));
  try {
    writeFile(
      dir,
      "ai-ddd.config.json",
      JSON.stringify(
        {
          schemaVersion: 2,
          context: { name: "docs-repo", code: "DOC" },
          locale: { base: "en", supported: ["ja"] },
          verification: {
            profile: "docs",
            docs: ["README.md", "docs/issue-rules.md", "openspec/specs"],
          },
        },
        null,
        2
      )
    );
    writeFile(dir, "README.md", "# Readme\n");
    writeFile(dir, "README.ja.md", "# 説明\n");
    stampTranslationFile(dir, "README.ja.md");
    writeFile(dir, "docs/issue-rules.md", "# Issue Rules\n");
    writeFile(dir, "docs/issue-rules.ja.md", "# 課題ルール\n");
    stampTranslationFile(dir, "docs/issue-rules.ja.md");
    writeFile(dir, "openspec/specs/sample/spec.md", "# Sample Spec\n");
    writeFile(dir, "openspec/specs/sample/spec.ja.md", "# サンプル仕様\n");
    stampTranslationFile(dir, "openspec/specs/sample/spec.ja.md");
    writeFile(dir, "docs/roadmap.md", "<!-- generated by ai-ddd roadmap; do not edit -->\n");
    writeFile(dir, "docs/roadmap.ja.md", "<!-- generated by ai-ddd roadmap; do not edit -->\n");

    const okReport = verifyProject(dir);
    assert.equal(okReport.ok, true, JSON.stringify(okReport.errors));
    assert.equal(okReport.stats.profile, "docs");

    // Mutate README.md to trigger stale translation detection
    writeFile(dir, "README.md", "# Readme Updated\n");
    const staleReport = verifyProject(dir);
    assert.equal(staleReport.ok, false);
    assert.ok(
      staleReport.errors.some((e) => e.includes("[Stale Translation]") && e.includes("README.ja.md")),
      JSON.stringify(staleReport.errors)
    );

    // Invalid profile value is rejected by loadProjectConfig
    writeFile(
      dir,
      "ai-ddd.config.json",
      JSON.stringify({
        schemaVersion: 2,
        locale: { base: "en", supported: ["ja"] },
        verification: { profile: "unknown" },
      })
    );
    const badReport = verifyProject(dir);
    assert.equal(badReport.ok, false);
    assert.ok(
      badReport.errors.some((e) => e.includes("verification.profile")),
      JSON.stringify(badReport.errors)
    );

    // Absolute and escaping paths in verification.docs are rejected
    for (const badPath of ["/etc/passwd", "../outside.md", "docs/../../outside.md", "."]) {
      writeFile(
        dir,
        "ai-ddd.config.json",
        JSON.stringify({
          schemaVersion: 2,
          locale: { base: "en", supported: ["ja"] },
          verification: { profile: "docs", docs: [badPath] },
        })
      );
      const traversalReport = verifyProject(dir);
      assert.equal(traversalReport.ok, false, `expected '${badPath}' to fail`);
      assert.ok(
        traversalReport.errors.some((e) => e.includes("[Invalid Verification Doc Path]")),
        `expected [Invalid Verification Doc Path] for '${badPath}', got: ${JSON.stringify(traversalReport.errors)}`
      );
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: governance docs-only verification profile checks");
