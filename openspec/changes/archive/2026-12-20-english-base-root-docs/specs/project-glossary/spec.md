## MODIFIED Requirements

### Requirement: English base and Japanese sibling glossary
`docs/glossary.md` MUST serve as the English base document and `docs/glossary.ja.md` MUST sit alongside it as the Japanese sibling. The first line of `docs/glossary.ja.md` MUST carry an `ai-ddd-translation` header recording the English base path in `source`, the base content SHA-256 in `sha256`, and `locale=ja`.

#### Scenario: Glossary sibling carries fresh translation header
- **GIVEN** `docs/glossary.md` has been updated
- **WHEN** `docs/glossary.ja.md` is updated and stamped with `ai-ddd i18n stamp docs/glossary.ja.md`
- **THEN** `ai-ddd glossary --check --target .` passes with exit code 0

## ADDED Requirements

### Requirement: Reject deprecated master-locale wording in active docs
`ai-ddd glossary --check` (or the root docs-profile self-check) MUST flag deprecated localization wording (`英語マスター` and `English master`) in active platform documentation (`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, and `openspec/specs/**`) so terminology stays aligned with `English base` / `英語基調`.

#### Scenario: Deprecated wording in an active spec fails verification
- **GIVEN** an active document under `openspec/specs/` contains `英語マスター` or `English master`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command fails with exit code 1 and reports the file and offending phrase

#### Scenario: Active docs free of deprecated wording pass verification
- **GIVEN** `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, and `openspec/specs/**` use `English base` / `英語基調`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the check passes with exit code 0
