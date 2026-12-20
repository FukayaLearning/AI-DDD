## ADDED Requirements

### Requirement: Docs-only verification profile for non-4-layer repositories
`ai-ddd.config.json` MAY specify `verification.profile: "docs"` along with an optional `verification.docs` array of repository-relative file or directory paths. When `verification.profile` is `"docs"`, `ai-ddd verify --target <dir>` MUST skip 4-layer DDD source, branchless driver, coverage exclusion, model integrity, traceability, and test-spec checks, and MUST instead verify `ai-ddd.config.json`, document translation completeness and freshness against `locale.base` for every locale in `locale.supported`, the platform glossary (if `docs/glossary.md` exists), and the issue roadmap (if `docs/issues/` exists).

#### Scenario: Docs-only profile passes on a root repository without 4-layer src
- **GIVEN** a repository with `ai-ddd.config.json` setting `locale: { base: "en", supported: ["ja"] }` and `verification.profile: "docs"` covering `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/concept.md`, `docs/glossary.md`, `docs/issue-rules.md`, `docs/issues`, and `openspec/specs`
- **WHEN** all configured base docs have fresh, properly stamped `.ja.md` siblings and glossary/roadmap checks pass
- **THEN** `ai-ddd verify --target .` exits with code 0 without requiring a 4-layer `src/` directory

#### Scenario: Docs-only profile catches stale root sibling translation
- **GIVEN** a repository using `verification.profile: "docs"` where `README.md` was modified after `README.ja.md` was stamped
- **WHEN** `ai-ddd verify --target .` is executed
- **THEN** the command fails with exit code 1 and reports `[Stale Translation] README.ja.md`

#### Scenario: Generated roadmap files are excluded from translation header checks
- **GIVEN** a repository using `verification.profile: "docs"` containing generated `docs/roadmap.md` and `docs/roadmap.ja.md`
- **WHEN** `ai-ddd verify --target .` is executed
- **THEN** `docs/roadmap.ja.md` is not flagged for a missing `ai-ddd-translation` header (its freshness is checked by `roadmap --check`)

### Requirement: Root repository docs follow English base with Japanese siblings
The AI-DDD root repository MUST configure `locale: { base: "en", supported: ["ja"] }` and maintain English base documents (`<name>.md`) with stamped Japanese siblings (`<name>.ja.md`) for `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/concept.md`, `docs/glossary.md`, `docs/issue-rules.md`, `docs/issues/ISS-*.md`, and all `openspec/specs/*/spec.md`.

#### Scenario: All root specs have stamped Japanese siblings
- **GIVEN** the 11 main specs under `openspec/specs/*/spec.md`
- **WHEN** `ai-ddd verify --target .` is executed
- **THEN** every `spec.md` is written in English and every `spec.ja.md` carries a valid, fresh `ai-ddd-translation` header with `locale=ja`
