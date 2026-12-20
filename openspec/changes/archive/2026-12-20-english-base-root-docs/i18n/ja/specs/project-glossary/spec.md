<!-- ai-ddd-translation: source=../../../../specs/project-glossary/spec.md sha256=e1ef9a0c825e4aa1faa6229a262717f804f6786dc0264f6f9408a4498d41afbe locale=ja -->

## MODIFIED Requirements

### Requirement: English base and Japanese sibling glossary
`docs/glossary.md` を英語基調とし、`docs/glossary.ja.md` を日本語版として併置 MUST する。`docs/glossary.ja.md` の 1 行目は `source`, `sha256`, `locale=ja` を記録する `ai-ddd-translation` ヘッダを持た MUST する。

#### Scenario: Glossary sibling carries fresh translation header
- **GIVEN** `docs/glossary.md` が更新された
- **WHEN** `docs/glossary.ja.md` を更新して `ai-ddd i18n stamp docs/glossary.ja.md` で刻印する
- **THEN** `ai-ddd glossary --check --target .` が終了コード 0 で成功する

## ADDED Requirements

### Requirement: Reject deprecated master-locale wording in active docs
`ai-ddd glossary --check` は、アクティブなプラットフォーム文書（`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, `openspec/specs/**`）内の旧表記（`英語マスター` および `English master`）を検出 MUST する。

#### Scenario: Deprecated wording in an active spec fails verification
- **GIVEN** `openspec/specs/` 配下のアクティブ文書が旧表記を含む
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** 終了コード 1 で失敗し、ファイルと該当フレーズを報告する

#### Scenario: Active docs free of deprecated wording pass verification
- **GIVEN** 対象アクティブ文書が `English base` / `英語基調` を使用している
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** 終了コード 0 で成功する
