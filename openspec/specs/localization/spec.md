# localization Specification

## Purpose
Manage derived-language translation artifacts (specs, design docs, test specs, domain docs) and Web UI display languages on top of a configured base language, and detect stale or inconsistent translations mechanically.

## Requirements

### Requirement: Project locale configuration
A project initialized with `ai-ddd` SHALL record a required base language (`locale.base`, any valid BCP 47 tag, default `en`) and an optional list of supported languages (`locale.supported`, zero or more unique valid BCP 47 tags excluding `base`) in `ai-ddd.config.json`. Legacy `{ master, user }` configs SHALL remain readable by automatic conversion to `{ base, supported }`.

#### Scenario: Locale is recorded at initialization
- **GIVEN** an empty target directory
- **WHEN** `ai-ddd init --base-locale en --supported-locales ja,fr ... --yes` runs
- **THEN** the project config records `locale.base: "en"` and `locale.supported: ["ja", "fr"]`, and generated `AGENTS.md` and OpenSpec config context instruct authoring in base locale `en` with derived translations for `ja` and `fr`

#### Scenario: Default locale is English only
- **GIVEN** non-interactive initialization (`--yes`) without locale flags
- **WHEN** initialization completes
- **THEN** `locale.base` is `en`, `locale.supported` is `[]`, and no derived translation files are required

#### Scenario: Legacy locale configuration remains readable
- **GIVEN** an existing project whose `ai-ddd.config.json` contains legacy `{ "master": "en", "user": "ja" }`
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the config is interpreted as `base: "en"`, `supported: ["ja"]`, and verification continues

#### Scenario: BCP 47 extension tags are accepted
- **GIVEN** valid BCP 47 extension tags such as `en-US-u-ca-gregory` or `de-DE-u-co-phonebk`
- **WHEN** `ai-ddd init` or `ai-ddd verify` validates the locale
- **THEN** `Intl.getCanonicalLocales()` accepts and canonicalizes them

#### Scenario: Malformed new locale configuration is rejected
- **GIVEN** `ai-ddd.config.json` contains malformed `locale` config (e.g., `{ "supported": "ja" }`, non-object `locale`, empty `{}`, or mixing `base` and `master`)
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** it does not fall back to legacy `{ master, user }`, fails with exit code 1, and reports the invalid config

### Requirement: Translated artifacts alongside base-language documents
When `locale.supported` contains one or more languages, the workflow MUST author base documents in `locale.base` first and create translated files for every supported language. Change artifacts (`proposal`, `specs`, `design`, `test-plan`) live under `i18n/<locale>/` inside the change directory with matching relative paths; persistent documents (main specs, `docs/domain/`, test specs) sit alongside the base file as `<basename>.<locale>.md`. Translations MUST match base IDs, identifiers, and GIVEN/WHEN/THEN structure. The base language itself MUST NOT appear as a derived target.

#### Scenario: Japanese translation is created for each change artifact
- **GIVEN** a project with `base: "en"` and `supported: ["ja"]` where `proposal.md` and `specs/<context>/<capability>/spec.md` are created
- **WHEN** the artifact authoring step completes
- **THEN** `i18n/ja/proposal.md` and `i18n/ja/specs/<context>/<capability>/spec.md` exist with matching Requirement/Scenario IDs and English identifiers

#### Scenario: Derived translations are created for every supported locale
- **GIVEN** a project with `base: "en"` and `supported: ["ja", "fr"]` where `proposal.md` and `specs/<context>/<capability>/spec.md` are created
- **WHEN** the artifact authoring step completes
- **THEN** both `i18n/ja/` and `i18n/fr/` contain `proposal.md` and `specs/<context>/<capability>/spec.md` with matching IDs and identifiers

#### Scenario: Persistent documents keep sibling translations
- **GIVEN** a project with `base: "en"` and `supported: ["ja"]` where a change is archived and main specs are updated
- **WHEN** the translation sync step completes
- **THEN** `openspec/specs/<context>/<capability>/spec.ja.md` and `docs/domain/ubiquitous-language.ja.md` sit beside their base files with the latest base content hashes

#### Scenario: Non-English base language uses English as a derived sibling
- **GIVEN** a project with `base: "ja"` and `supported: ["en"]` where a change is archived and main specs are updated
- **WHEN** the translation sync step completes
- **THEN** `openspec/specs/<context>/<capability>/spec.md` is the `ja` base document and `spec.en.md` sits beside it with the latest base hash

#### Scenario: OpenSpec validation ignores translation files
- **GIVEN** a change containing base `spec.md` and derived `spec.ja.md`
- **WHEN** `openspec validate --strict` runs
- **THEN** only the base spec is validated and no duplication or format errors occur from translation files

### Requirement: Stale translation detection
Each translation file SHALL record its base document content hash in an `ai-ddd-translation` header. `ai-ddd verify` MUST report mismatched hashes, orphan translations whose base does not exist, path/header locale mismatches, and redundant derived translations matching `locale.base`. Missing required translations for any locale in `locale.supported` are also violations.

#### Scenario: Base edited without updating translation
- **GIVEN** base `design.md` was updated without updating the recorded hash in `i18n/ja/design.md`
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the stale translation file and its base document

#### Scenario: Required translation is missing
- **GIVEN** a project with `base: "en"` and `supported: ["ja", "fr"]` where `docs/domain/ubiquitous-language.fr.md` is missing
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the missing translation file

#### Scenario: Redundant translation for the base locale is rejected
- **GIVEN** a project with `base: "en"` containing `docs/domain/ubiquitous-language.en.md`
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the redundant derived translation

### Requirement: Localized Web UI
The Presentation layer Web UI SHALL load all display text from per-locale message catalogs. The base-locale (`locale.base`) catalog is always required and MUST be rendered by default. Catalogs for every locale in `locale.supported` MUST exist and match the base catalog's key set. The HTML `lang` attribute MUST match the active locale, and runtime switching between the base locale and all supported locales SHALL be supported.

#### Scenario: UI renders in the configured locale
- **GIVEN** a Web UI initialized with `base: "en"` and `supported: ["ja", "fr"]`
- **WHEN** rendered with defaults and with each supported locale (`ja`, `fr`)
- **THEN** the default renders `<html lang="en">` with English catalog strings, and switching renders the chosen locale's strings and `<html lang>`

#### Scenario: Catalog key mismatch is rejected
- **GIVEN** a key in the base catalog is missing from a supported-locale catalog, or the supported-locale catalog file is missing
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the missing key or catalog

### Requirement: Web UI catalogs track base catalog hashes
Each `presentation/i18n/` directory SHALL record the SHA-256 hash of the base catalog tracked by each derived catalog in `translations.lock.json`. `ai-ddd verify` MUST report missing entries, source mismatches, and hash mismatches, and `ai-ddd i18n stamp` SHALL update the file. Derived translations and catalogs outside `locale.supported` SHALL emit only a non-blocking `[Unsupported Translation Locale]` warning.

#### Scenario: Base catalog change without re-stamping lock is rejected
- **GIVEN** a base catalog recorded in `presentation/i18n/translations.lock.json` is edited without re-stamping
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Stale Catalog Translation]`

#### Scenario: Missing catalog hash entry is rejected
- **GIVEN** `locale.supported` is non-empty (or a derived catalog exists) while `translations.lock.json` or the locale entry is missing
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Missing Catalog Hash]`

#### Scenario: Stamping a Web UI catalog updates translations.lock.json
- **GIVEN** base and derived catalogs exist under `presentation/i18n/`
- **WHEN** `ai-ddd i18n stamp --target <dir> <catalog-file>` runs
- **THEN** `translations.lock.json` in the same directory is updated with `<locale>`'s `source` and latest `sha256`, and subsequent `ai-ddd verify` succeeds

#### Scenario: Unsupported locale translation or catalog emits warning without failing
- **GIVEN** a project with `locale.supported: ["ja"]` containing a freshly stamped `docs/domain/ubiquitous-language.fr.md` or key-matched, hash-recorded `fr.ts` catalog
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command exits with code 0 and emits an `[Unsupported Translation Locale]` warning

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
