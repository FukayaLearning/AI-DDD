# project-glossary Specification

## Purpose

Manage platform-specific vocabulary and Bounded Context domain vocabulary in two distinct layers so definitions and locations can be verified in a single place.

## Requirements

### Requirement: Two-layer vocabulary boundary

The platform SHALL manage vocabulary in two layers. Layer 1 is meta vocabulary in `docs/glossary.md`; Layer 2 is domain vocabulary in each Bounded Context's `docs/domain/ubiquitous-language.md`. The glossary MUST NOT define domain-specific terms, keeping the UL as the single source of truth for Bounded Context domain vocabulary.

#### Scenario: Meta term is resolved in the glossary
- **GIVEN** meta terms such as USDM, Request, Issue, Requirement Specification, or Design
- **WHEN** a reader consults `docs/glossary.md`
- **THEN** each term's definition and relevant links are available without opening a Bounded Context domain document

#### Scenario: Domain term stays in the ubiquitous language
- **GIVEN** a Bounded Context domain term such as `Order` or `Money`
- **WHEN** a reader looks up its definition
- **THEN** `docs/glossary.md` does not define it and links to the UL as the single definition source

### Requirement: Glossary content coverage

`docs/glossary.md` MUST include at least `USDM`, `Request`, `Issue`, `Requirement Specification`, and `Design`. It SHALL also group platform meta terms, strategic DDD terms, tactical DDD terms, and tool/agent names into sections.

#### Scenario: Required meta terms are present
- **GIVEN** `docs/glossary.md`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the term IDs `USDM`, `Request`, `Issue`, `Requirement Specification`, and `Design` are all detected and the check succeeds

#### Scenario: Required term is missing
- **GIVEN** the `USDM` row is removed from `docs/glossary.md`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command fails with exit code 1 and reports the missing term ID

### Requirement: Machine-readable term identifiers

Each glossary term SHALL be represented as a Markdown table row whose first header column is `Term ID`. The first column of every row MUST be a stable English term ID, and `docs/glossary.ja.md` MUST use the same term IDs.

#### Scenario: English and Japanese glossaries share term IDs
- **GIVEN** `docs/glossary.md` and `docs/glossary.ja.md`
- **WHEN** their `Term ID` columns are compared
- **THEN** the sets of term IDs match

#### Scenario: Term ID exists only in one language
- **GIVEN** a term ID that exists only in `docs/glossary.ja.md`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command fails with exit code 1 and reports the term ID missing from the English glossary

### Requirement: English base and Japanese sibling glossary

`docs/glossary.md` MUST serve as the English base document and `docs/glossary.ja.md` MUST sit alongside it as the Japanese sibling. The first line of `docs/glossary.ja.md` MUST carry an `ai-ddd-translation` header recording the English base path in `source`, the base content SHA-256 in `sha256`, and `locale=ja`.

#### Scenario: Japanese glossary is missing
- **GIVEN** `docs/glossary.md` exists but `docs/glossary.ja.md` does not
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command fails with exit code 1 and reports the missing Japanese sibling

#### Scenario: Japanese glossary is stale
- **GIVEN** `docs/glossary.md` was edited without updating `docs/glossary.ja.md`'s hash
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command fails with exit code 1 and reports the stale Japanese sibling

#### Scenario: Glossary sibling carries fresh translation header
- **GIVEN** `docs/glossary.md` has been updated
- **WHEN** `docs/glossary.ja.md` is updated and stamped with `ai-ddd i18n stamp docs/glossary.ja.md`
- **THEN** `ai-ddd glossary --check --target .` passes with exit code 0

### Requirement: Reference integrity verification

`ai-ddd glossary --check` MUST verify that Markdown relative links in both English and Japanese glossaries resolve to existing files and heading anchors, that term ID sets match, that required terms exist, and that the translation header is fresh. Semantic validity and UL overlap checks SHALL be left to human review.

#### Scenario: Broken relative link is reported
- **GIVEN** `docs/glossary.md` links to a nonexistent `docs/missing.md`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command fails with exit code 1 and reports the broken link and target

#### Scenario: External URL is not fetched
- **GIVEN** `docs/glossary.md` links to an external URL such as `https://example.com/spec`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command does not fetch the external URL and succeeds

#### Scenario: Semantic validity is not machine-checked
- **GIVEN** a definition drifts semantically while links, term IDs, required terms, and translation header remain valid
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command succeeds, leaving semantic validity to human review

### Requirement: Reject deprecated master-locale wording in active docs

`ai-ddd glossary --check` MUST flag deprecated localization wording (`英語マスター` and `English master`) in active platform documentation (`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, and `openspec/specs/**`) so terminology stays aligned with `English base` / `英語基調`.

#### Scenario: Deprecated wording in an active spec fails verification
- **GIVEN** an active document under `openspec/specs/` contains deprecated prose wording outside inline code
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command fails with exit code 1 and reports the file and offending phrase

#### Scenario: Active docs free of deprecated wording pass verification
- **GIVEN** `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, and `openspec/specs/**` use `English base` / `英語基調`
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the check passes with exit code 0
