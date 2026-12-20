<!-- ai-ddd-translation: source=../../../../specs/localization/spec.md sha256=cd86fd458db2b8a7b38c66a821de6b22835a69261df3beddbb8e5fe6a8ba440f locale=ja -->

## ADDED Requirements

### Requirement: Docs-only verification profile for non-4-layer repositories
`ai-ddd.config.json` は `verification.profile: "docs"` およびリポジトリ相対パス配列の任意 `verification.docs` を指定 MAY できる。`"docs"` の場合、`ai-ddd verify --target <dir>` は 4 層 DDD ソース検査をスキップ MUST し、代わりに設定、文書翻訳の網羅性と鮮度、プラットフォーム用語集、および課題ロードマップを検証 MUST する。

#### Scenario: Docs-only profile passes on a root repository without 4-layer src
- **GIVEN** `locale: { base: "en", supported: ["ja"] }` と `verification.profile: "docs"` を設定したリポジトリ
- **WHEN** 全対象基調文書に最新・刻印済みの `.ja.md` があり、用語集とロードマップ検査が成功する
- **THEN** 4 層 `src/` を要求せずに終了コード 0 で終了する

#### Scenario: Docs-only profile catches stale root sibling translation
- **GIVEN** `README.ja.md` 刻印後に `README.md` が変更されたリポジトリ
- **WHEN** `ai-ddd verify --target .` を実行する
- **THEN** 終了コード 1 で失敗し、`[Stale Translation] README.ja.md` を報告する

#### Scenario: Generated roadmap files are excluded from translation header checks
- **GIVEN** 生成物の `docs/roadmap.md` と `docs/roadmap.ja.md` を含むリポジトリ
- **WHEN** `ai-ddd verify --target .` を実行する
- **THEN** `docs/roadmap.ja.md` はヘッダ欠落として報告されない

### Requirement: Root repository docs follow English base with Japanese siblings
AI-DDD ルートリポジトリは `locale: { base: "en", supported: ["ja"] }` を設定 MUST し、`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/concept.md`, `docs/glossary.md`, `docs/issue-rules.md`, `docs/issues/ISS-*.md`, および全 `openspec/specs/*/spec.md` の英語基調文書と刻印済み `.ja.md` 派生を維持 MUST する。

#### Scenario: All root specs have stamped Japanese siblings
- **GIVEN** `openspec/specs/*/spec.md` の 11 仕様
- **WHEN** `ai-ddd verify --target .` を実行する
- **THEN** 全 `spec.md` が英語で書かれ、全 `spec.ja.md` が最新・有効な `locale=ja` ヘッダを持つ
