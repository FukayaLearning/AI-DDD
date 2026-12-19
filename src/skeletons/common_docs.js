import crypto from "node:crypto";
import { formatTranslationHeader } from "../i18n.js";

function sha256(text) {
  return crypto.createHash("sha256").update(text.replace(/\r\n/g, "\n"), "utf8").digest("hex");
}

function stamp(sourceName, baseText, locale, translatedBody) {
  const header = formatTranslationHeader({
    source: sourceName,
    sha256: sha256(baseText),
    locale,
  });
  return `${header}\n\n${translatedBody}`;
}

function renderDocsForLocale({ projectName, contextName, contextCode, locale }) {
  const C = contextCode;
  const lower = String(locale || "en").toLowerCase();
  const isEn = lower === "en";
  const isJa = lower === "ja";
  const prefix = !isEn && !isJa ? `[${locale}] ` : "";

  const ul = isJa
    ? `# ユビキタス言語 (${locale}) — ${contextName}

> 単一境界づけられたコンテキスト: **${projectName}** (\`${contextName}\`, \`${C}\`)
> ここに定義された用語は OpenSpec 仕様・ドメインコード・テストの識別子と一致させること。

| Term (English Identifier) | Domain Meaning | Layer / Pattern | Notes |
| :--- | :--- | :--- | :--- |
| \`Result<T, E>\` | 成功 (\`Ok\`) または型付き失敗 (\`Err\`) | Domain Shared | 想定される失敗はすべて値で表現 |
| \`HealthStatus\` | この境界づけられたコンテキストの稼働状態 | Domain Entity | \`domain/entities/health/\` 配下 |
| \`DomainError\` | 型付きドメイン・インフラエラー | Domain Error | \`domain/entities/health/\` 配下 |
| \`ClockPort\` | 現在時刻 (ISO) を取得するポート | Domain Service Port | \`domain/services/health/\` で宣言、\`infrastructure/repositories/health/\` で実装 |
| \`GetHealthUseCase\` | \`HealthStatus\` を返すユースケース | Application Service | \`application/services/health/\` 配下 |
`
    : `# ${prefix}Ubiquitous Language — ${contextName}

> Single Bounded Context repository: **${projectName}** (\`${contextName}\`, \`${C}\`)
> Every term defined here MUST match identifiers in OpenSpec specs, domain code, and tests.

| Term (English Identifier) | Domain Meaning | Layer / Pattern | Notes |
| :--- | :--- | :--- | :--- |
| \`Result<T, E>\` | Explicit success (\`Ok\`) or typed failure (\`Err\`) | Domain Shared | All expected errors are values |
| \`HealthStatus\` | Operational status of this Bounded Context service | Domain Entity | Under \`domain/entities/health/\` |
| \`DomainError\` | Typed domain/infrastructure error union | Domain Error | Under \`domain/entities/health/\` |
| \`ClockPort\` | Port reading current ISO timestamp | Domain Service Port | Declared in \`domain/services/health/\`, implemented in \`infrastructure/repositories/health/\` |
| \`GetHealthUseCase\` | Use case returning \`HealthStatus\` | Application Service | Under \`application/services/health/\` |
`;

  const cm = isJa
    ? `# コンテキストマップ (${locale}) — ${contextName}

- **所有する境界づけられたコンテキスト**: \`${contextName}\` (\`${C}\`, リポジトリ: \`${projectName}\`)
- **リポジトリ間 OpenSpec 連携**: \`T.B.D.\`

## 外部コンテキストとの関係

| Upstream / External Context | Repository | Relationship / Pattern | Application / ACL Port | Status |
| :--- | :--- | :--- | :--- | :--- |
| *(ACL ポート導入時に外部コンテキストを追記)* | Separate Repository | ACL / Customer-Supplier | \`application/ports/<external-context>/\` | \`T.B.D.\` |
`
    : `# ${prefix}Context Map — ${contextName}

- **Owned Bounded Context**: \`${contextName}\` (\`${C}\`, repository: \`${projectName}\`)
- **Cross-Repository OpenSpec Federation**: \`T.B.D.\`

## External Context Relationships

| Upstream / External Context | Repository | Relationship / Pattern | Application / ACL Port | Status |
| :--- | :--- | :--- | :--- | :--- |
| *(Add external Bounded Contexts here as ACL ports are introduced)* | Separate Repository | ACL / Customer-Supplier | \`application/ports/<external-context>/\` | \`T.B.D.\` |
`;

  const spec = isJa
    ? `# ${contextName}/health 仕様 (${locale})

## Purpose

${contextName} 境界づけられたコンテキストの稼働状態報告を提供し、時刻取得が利用不可の場合は型付き \`Result<T, E>\` エラーを返す。

## Requirements

### Requirement: REQ-${C}-001 Report service health status
システムは \`ClockPort\` 経由で現在時刻を評価し、成功時は \`HealthStatus\`、失敗時は \`DomainError\` を返却 SHALL する。

#### Scenario: SCN-${C}-001-01 Service reports healthy status
- **GIVEN** クロックドライバが有効な ISO タイムスタンプを返す
- **WHEN** 利用者がサービスの稼働状態を要求する
- **THEN** システムは \`HealthStatus\` を返し、正常画面を描画する

#### Scenario: SCN-${C}-001-02 Service reports clock unavailable
- **GIVEN** クロックドライバが失敗するか空のタイムスタンプを返す
- **WHEN** 利用者がサービスの稼働状態を要求する
- **THEN** システムは \`CLOCK_UNAVAILABLE\` を返し、利用不可画面を描画する
`
    : `# ${prefix}${contextName}/health Specification

## Purpose

Provides health status reporting for the ${contextName} Bounded Context, returning typed \`Result<T, E>\` failures when the underlying clock is unavailable.

## Requirements

### Requirement: REQ-${C}-001 Report service health status
The system SHALL evaluate the current timestamp via \`ClockPort\` and return \`HealthStatus\` on success or \`DomainError\` on failure.

#### Scenario: SCN-${C}-001-01 Service reports healthy status
- **GIVEN** the clock driver returns a valid ISO timestamp
- **WHEN** a user requests the service health status
- **THEN** the system returns \`HealthStatus\` and renders the healthy status page

#### Scenario: SCN-${C}-001-02 Service reports clock unavailable
- **GIVEN** the clock driver fails or returns an empty timestamp
- **WHEN** a user requests the service health status
- **THEN** the system returns \`CLOCK_UNAVAILABLE\` and renders the service unavailable page
`;

  const unitDomain = `# ${prefix}${isJa ? "単体テスト仕様書" : "Unit Test Specification"} — domain/entities/health

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| \`UT-${C}-001\` | \`createHealthStatus\` | Equivalence partitioning | Valid trimmed ISO timestamp | \`Ok(HealthStatus)\` | \`REQ-${C}-001\` | \`tests/unit/domain_application\` |
| \`UT-${C}-002\` | \`createHealthStatus\` | Boundary value (empty) | Whitespace-only timestamp | \`Err(INVALID_TIMESTAMP)\` | \`REQ-${C}-001\` | \`tests/unit/domain_application\` |
`;

  const unitInfra = `# ${prefix}${isJa ? "単体テスト仕様書" : "Unit Test Specification"} — infrastructure/mappers/health & infrastructure/repositories/health

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| \`UT-${C}-003\` | \`mapRawTimestamp\` | Equivalence partitioning | Valid and blank strings | \`Ok\` / \`Err(CLOCK_UNAVAILABLE)\` | \`REQ-${C}-001\` | \`tests/unit/infrastructure\` |
| \`UT-${C}-004\` | \`SystemClockAdapter\` | Mock driver failure | Driver returns ISO / throws I/O error | \`Ok\` / \`Err(CLOCK_UNAVAILABLE)\` | \`SCN-${C}-001-02\` | \`tests/unit/infrastructure\` |
`;

  const unitApp = `# ${prefix}${isJa ? "単体テスト仕様書" : "Unit Test Specification"} — application/services/health

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| \`UT-${C}-005\` | \`CheckHealthService\` | Scenario 1-to-1 | Mock \`ClockPort\` returns \`Ok\` | \`Ok(HealthStatus)\` | \`SCN-${C}-001-01\` | \`tests/unit/domain_application\` |
| \`UT-${C}-006\` | \`CheckHealthService\` | Scenario 1-to-1 | Mock \`ClockPort\` returns \`Err\` | \`Err(CLOCK_UNAVAILABLE)\` | \`SCN-${C}-001-02\` | \`tests/unit/domain_application\` |
`;

  const unitPres = `# ${prefix}${isJa ? "単体テスト仕様書" : "Unit Test Specification"} — presentation/controllers/health & presentation/views/health

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| \`UT-${C}-007\` | Web UI Health & Error Views | Headless browser branch | Mock UseCase \`Ok\`, \`Err\`, and unknown route \`/missing\` | Expected DOM text, localized catalog & \`<html lang>\`, 404 view | \`REQ-${C}-001\` | \`tests/unit/presentation.browser\` |
`;

  const intSpec = `# ${prefix}${isJa ? "結合テスト仕様書" : "Integration Test Specification"} — ${contextName}/health

## Test Cases

| ID | Title | Traces (SCN) | Technique | Preconditions (GIVEN) | Steps (WHEN) | Expected (THEN) | Priority | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| \`IT-${C}-001\` | End-to-end health check | \`SCN-${C}-001-01\` | Scenario E2E | Real \`drivers/clock\` and \`main\` wired | Request \`/\` on running artifact | Healthy status rendered for \`${contextName}\` | P1 | \`scripts/test-integration.sh\` |
| \`IT-${C}-002\` | Clock unavailable / not-found handling | \`SCN-${C}-001-02\` | Error guessing | Real artifact running | Request unknown route or simulated failure | Localized error / 404 response | P2 | \`scripts/test-integration.sh\` |

## Abnormal-Path Checklist

| Category | Case IDs | N/A Reason |
| :--- | :--- | :--- |
| Input boundary & invalid values | | Health check endpoint accepts no user input parameters |
| Invalid state transition | | Stateless read-only health query |
| External dependency failure (timeout / declined / unavailable) | \`IT-${C}-002\` | |
| Persistence / storage failure | | No persistent storage in health skeleton |
| Duplicate / concurrent conflict | | Read-only idempotent query |
| Target not found | \`IT-${C}-002\` | |
| Locale-specific rendering | \`IT-${C}-001\` | |
`;

  return { ul, cm, spec, unitDomain, unitInfra, unitApp, unitPres, intSpec };
}

export function generateSkeletonDocs({
  projectName,
  contextName,
  contextCode,
  baseLocale = "en",
  supportedLocales = [],
  locale,
}) {
  const resolvedBase = baseLocale || "en";
  const resolvedSupported =
    Array.isArray(supportedLocales) && supportedLocales.length > 0
      ? supportedLocales
      : locale && locale.toLowerCase() !== resolvedBase.toLowerCase()
        ? [locale]
        : [];

  const base = renderDocsForLocale({
    projectName,
    contextName,
    contextCode,
    locale: resolvedBase,
  });

  const files = {};
  files["docs/domain/ubiquitous-language.md"] = base.ul;
  files["docs/domain/context-map.md"] = base.cm;
  files[`openspec/specs/${contextName}/health/spec.md`] = base.spec;
  files["docs/testing/unit/domain/health.md"] = base.unitDomain;
  files["docs/testing/unit/infrastructure/health.md"] = base.unitInfra;
  files["docs/testing/unit/application/health.md"] = base.unitApp;
  files["docs/testing/unit/presentation/health.md"] = base.unitPres;
  files["docs/testing/integration/health.md"] = base.intSpec;

  for (const loc of resolvedSupported) {
    if (!loc || loc.toLowerCase() === resolvedBase.toLowerCase()) continue;
    const derived = renderDocsForLocale({ projectName, contextName, contextCode, locale: loc });
    files[`docs/domain/ubiquitous-language.${loc}.md`] = stamp(
      "ubiquitous-language.md",
      base.ul,
      loc,
      derived.ul
    );
    files[`docs/domain/context-map.${loc}.md`] = stamp("context-map.md", base.cm, loc, derived.cm);
    files[`openspec/specs/${contextName}/health/spec.${loc}.md`] = stamp(
      "spec.md",
      base.spec,
      loc,
      derived.spec
    );
    files[`docs/testing/unit/domain/health.${loc}.md`] = stamp(
      "health.md",
      base.unitDomain,
      loc,
      derived.unitDomain
    );
    files[`docs/testing/unit/infrastructure/health.${loc}.md`] = stamp(
      "health.md",
      base.unitInfra,
      loc,
      derived.unitInfra
    );
    files[`docs/testing/unit/application/health.${loc}.md`] = stamp(
      "health.md",
      base.unitApp,
      loc,
      derived.unitApp
    );
    files[`docs/testing/unit/presentation/health.${loc}.md`] = stamp(
      "health.md",
      base.unitPres,
      loc,
      derived.unitPres
    );
    files[`docs/testing/integration/health.${loc}.md`] = stamp(
      "health.md",
      base.intSpec,
      loc,
      derived.intSpec
    );
  }

  return files;
}
