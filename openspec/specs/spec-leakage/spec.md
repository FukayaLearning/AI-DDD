# spec-leakage Specification

## Purpose
Mechanically detect implementation leakage (error codes, architectural role names, internal CamelCase class names, and technology or framework terms) in English base OpenSpec specification files while supporting configurable allowlists/denylists and incremental adoption on changed specs.

## Requirements

### Requirement: Default implementation-leakage pattern detection
`checkSpecLeakage` SHALL detect leakage across four rule groups: `error-code` (`ERR_*`/`E_*`), `arch-role` (`Controller`, `Repository`, `Mapper`, `Gateway`, `DTO`), `internal-class` (CamelCase implementation suffixes), and `tech-term` (SQL/HTTP/format/framework terms). Overlapping matches at the same index and term on a line MUST be deduplicated. Each finding MUST be formatted as `[Spec Leakage] <rel>:<line> '<term>' (<rule>)`. Clean domain vocabulary MUST yield zero findings.

#### Scenario: Default rules flag leaked terms with file, line, and rule
- **GIVEN** an active change `spec.md` containing `ERR_INVALID_ORDER`, `InvoiceService`, `OrderMapperImpl`, `Repository`, `HTTP`, and `JSON` on line 3
- **WHEN** `checkSpecLeakage` runs
- **THEN** each term is reported with its repository-relative file path, line number `3`, quoted term, and rule name (covering `error-code`, `internal-class`, `arch-role`, and `tech-term` groups, including `SELECT`/`INSERT`/`UPDATE`/`DELETE`/`HTTP`/`HTTPS`/`JSON`/`YAML`/`SQL`/`Playwright`/`React`/`Vue`/`Angular`/`Express`/`FastAPI`/`PostgreSQL`/`MySQL`/`Redis`/`Docker` and suffixes like `Service`/`Impl`/`Handler`/`Manager`/`Factory`/`Adapter`/`Client`/`DAO`/`DTO`/`Entity`/`Model`/`Request`/`Response`/`Exception`/`Error`/`Validator`/`Processor`/`Provider`/`Resolver`/`Serializer`/`Deserializer`/`Store`/`Cache`/`Queue`/`Worker`)

#### Scenario: Overlapping default rules do not duplicate findings
- **GIVEN** a line containing a term matched by multiple default rules at the same index (such as `DTO`, which matches both `arch-role` and `internal-class`)
- **WHEN** `checkSpecLeakage` runs
- **THEN** each `(index, term)` occurrence on a line is emitted only once

#### Scenario: Clean domain vocabulary produces no findings
- **GIVEN** an active change `spec.md` describing observable behavior strictly in domain terms such as `Order`, `Payment`, and `Customer`
- **WHEN** `checkSpecLeakage` runs
- **THEN** zero findings are returned

### Requirement: English-base-only target filtering and incremental scoping
`findSpecFiles` MUST scan only English base `spec.md` files under `openspec/specs/` and active `openspec/changes/<change>/specs/` (including directly placed `specs/spec.md`), ignoring `archive/`, `i18n/`, `design.md`, and locale siblings such as `spec.ja.md`. When `changedFiles` or `base` is given, scanning MUST restrict to matching changed files. Without `changedFiles`, `base`, or `scanAll: true`, scanning MUST default to active change delta specs only.

#### Scenario: Translations, design documents, and archived specs are ignored
- **GIVEN** leakage terms placed in `openspec/specs/orders/spec.ja.md`, `openspec/changes/foo/design.md`, and `openspec/changes/archive/2026-12-01-old/specs/orders/spec.md`
- **WHEN** `findSpecFiles` and `checkSpecLeakage` run with `scanAll: true`
- **THEN** zero files are selected and zero findings are reported

#### Scenario: Default mode scans only active change delta specs
- **GIVEN** pre-existing leakage in `openspec/specs/legacy/spec.md` and clean text in `openspec/changes/active/specs/orders/spec.md`
- **WHEN** `checkSpecLeakage` runs without `changedFiles`, `base`, or `scanAll: true`
- **THEN** `openspec/specs/legacy/spec.md` is skipped and zero findings are reported

#### Scenario: Explicit changed-file or base-ref scoping scans only matching changed specs
- **GIVEN** `openspec/specs/touched/spec.md` contains `InvoiceService` and `openspec/specs/legacy/spec.md` contains `HTTP`
- **WHEN** `checkSpecLeakage` runs with `changedFiles: ["openspec/specs/touched/spec.md", "openspec/specs/legacy/spec.ja.md"]` (or an equivalent `--base <ref>` diff of `<base>...HEAD` plus working tree changes and untracked files)
- **THEN** only `openspec/specs/touched/spec.md` is scanned and reported

#### Scenario: Directly placed change spec file is matched
- **GIVEN** an active change defines `openspec/changes/active/specs/spec.md` containing `HTTP`
- **WHEN** `checkSpecLeakage` runs with `changedFiles: ["openspec/changes/active/specs/spec.md"]`
- **THEN** the file is matched and `HTTP` is reported

### Requirement: Configurable specLeakage settings and verifier integration
`loadProjectConfig` SHALL validate `specLeakage` (`enabled`, `allowlist`, `denylist`), defaulting to `{ enabled: true, allowlist: [], denylist: [] }`. `checkSpecLeakage` MUST return empty when `enabled: false`, skip exact `allowlist` matches, and report word-boundary `denylist` matches as `(denylist)`. `verifyProject` MUST run it on `ddd-driven` projects (errors on schema v2+, warnings on v1) and skip it when `verification.profile` is `"docs"`.

#### Scenario: Allowlist, denylist, and disable toggle control leakage findings
- **GIVEN** an active change `spec.md` containing `JSON` and `AcmeInternal`
- **WHEN** `checkSpecLeakage` runs with `{ enabled: false }` or with `{ allowlist: ["JSON"], denylist: ["AcmeInternal"] }`
- **THEN** `{ enabled: false }` returns zero findings, and the allowlist/denylist configuration suppresses `JSON` while reporting `AcmeInternal` with `(denylist)`

#### Scenario: Malformed specLeakage configuration is rejected
- **GIVEN** `ai-ddd.config.json` sets `specLeakage` to an array, `{ enabled: "false" }`, `{ allowlist: "JSON" }`, or `{ denylist: [123] }`
- **WHEN** `loadProjectConfig` parses the file
- **THEN** it returns `config: null` with an error mentioning `specLeakage`

#### Scenario: Docs-only verification profile skips spec leakage checks
- **GIVEN** a repository with `ai-ddd.config.json` setting `verification.profile: "docs"`
- **WHEN** `ai-ddd verify --target .` runs
- **THEN** `verifyProject` returns after docs, glossary, and roadmap checks without running `checkSpecLeakage`

### Requirement: Environment-variable access leakage detection
`DEFAULT_LEAKAGE_RULES` in `src/leakage.js` SHALL include an `env-access` rule matching raw environment-variable lookup expressions (`process.env.<KEY>`, `os.environ`, `os.getenv`, `os.Getenv`, and `env::var`) in English base `spec.md` files, reporting them as `[Spec Leakage] <rel>:<line> '<term>' (env-access)`.

#### Scenario: Raw env access expressions in spec.md are flagged
- **GIVEN** an active change `spec.md` referencing `process.env.RETRY_LIMIT`, `os.getenv`, `os.Getenv`, or `env::var`
- **WHEN** `checkSpecLeakage` runs
- **THEN** each occurrence is reported with rule `(env-access)`
