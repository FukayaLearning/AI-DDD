# Spec Delta

## MODIFIED Requirements

### Requirement: Interactive and non-interactive project initialization
The CLI SHALL provide an `ai-ddd init` command supporting interactive prompts and non-interactive flags (`--target`, `--name`, `--context`, `--context-code`, `--lang`, `--dist`, `--base-locale`, `--supported-locales`, legacy `--locale`, `--tools`, `--global-schema`, `--yes`) for `typescript`, `python`, `go`, or `rust`, distribution mode `docker`, `binary`, or `library`, a required base locale (default `en`), and zero or more optional supported locales. `ai-ddd init` SHALL persist the validated `distribution` value (`docker`, `binary`, or `library`) in `ai-ddd.config.json`.

#### Scenario: Non-interactive initialization creates runnable clean skeleton
- **GIVEN** an empty or existing target directory
- **WHEN** `ai-ddd init --target <dir> --name <name> --context <ctx> --lang typescript --dist docker --yes` runs
- **THEN** `<dir>` receives `openspec/schemas/ddd-driven/`, `openspec/config.yaml` (`schema: ddd-driven`), AI tool configs, `docs/domain/`, `docs/testing/` test specification skeletons, a module-subdivided 4-layer skeleton with `Result<T, E>` and test case IDs, unit/C1 coverage config, Mock+Playwright test harness, Docker integration test scaffolding, and `ai-ddd.config.json` with `locale: { base: "en", supported: [] }`, and `ai-ddd verify` succeeds on it

#### Scenario: Global schema deployment option
- **GIVEN** `--global-schema` is passed to `ai-ddd init`
- **WHEN** initialization executes
- **THEN** the `ddd-driven` schema is also installed into `${XDG_DATA_HOME:-~/.local/share}/openspec/schemas/ddd-driven`

#### Scenario: Non-English locale initialization
- **GIVEN** `--locale ja` is passed to `ai-ddd init`
- **WHEN** initialization executes
- **THEN** it is treated as `--base-locale en --supported-locales ja`, recording `locale: { base: "en", supported: ["ja"] }`, generating stamped `docs/domain/*.ja.md` translations, and emitting `en` and `ja` message catalogs with Web UI rendering in base locale `en` by default and switching to `ja` via `APP_LOCALE=ja`

#### Scenario: Multi-supported locales initialization
- **GIVEN** `--base-locale en --supported-locales ja,fr` is passed to `ai-ddd init`
- **WHEN** initialization executes
- **THEN** `ai-ddd.config.json` records `locale: { base: "en", supported: ["ja", "fr"] }`, stamped `*.ja.md` and `*.fr.md` translations are generated for persistent docs, `presentation/i18n/` contains `en`, `ja`, and `fr` message catalogs, and the Web UI renders in `en` by default while supporting switching to `ja` and `fr`

#### Scenario: Non-English base locale initialization
- **GIVEN** `--base-locale ja --supported-locales en` is passed to `ai-ddd init`
- **WHEN** initialization executes
- **THEN** `ai-ddd.config.json` records `locale: { base: "ja", supported: ["en"] }`, base `.md` documents are generated in `ja`, stamped `*.en.md` derived translations are generated, and the Web UI renders in `ja` by default while supporting switching to `en`

#### Scenario: Conflicting locale flags are rejected without writing files
- **GIVEN** `--locale ja` is passed together with `--base-locale` or `--supported-locales`
- **WHEN** `ai-ddd init` runs
- **THEN** the command exits with code 1 without writing files and reports the conflicting flags

#### Scenario: Invalid locale code is rejected
- **GIVEN** `--base-locale`, `--supported-locales`, or `--locale` contains an invalid BCP 47 tag (including an explicitly empty value such as `--base-locale ""`), or `--supported-locales` includes the base locale
- **WHEN** `ai-ddd init` runs
- **THEN** the command exits with code 1 without writing files and reports the invalid or colliding locale

#### Scenario: Interactive initialization prompts for base and supported locales
- **GIVEN** an interactive TTY session running `ai-ddd init` without language flags
- **WHEN** initialization prompts for project options
- **THEN** the user is prompted for the required base locale (default `en`) and optional comma-separated supported locales (default empty); invalid BCP 47 tags, malformed CSV (such as empty entries), or supported locales colliding with the base locale print an error and re-prompt immediately until valid input is entered (`none` or empty input accepts no supported locales)

#### Scenario: Distribution mode is persisted in project configuration
- **GIVEN** `--dist docker`, `--dist binary`, or `--dist library` is passed to `ai-ddd init`
- **WHEN** initialization completes
- **THEN** `ai-ddd.config.json` records `distribution` with that value, and `loadProjectConfig` validates it against `docker`, `binary`, or `library`

### Requirement: Static architecture and coverage governance verification
The CLI SHALL provide an `ai-ddd verify --target <dir>` command (accepting optional `--base <ref>`) that exits non-zero if layer dependency violations, inline coverage-exclusion comments, conditional branches inside `infrastructure/drivers/`, DDD model-integrity violations, or specification implementation-leakage findings (on `ddd-driven` projects when `specLeakage.enabled !== false`) are detected. Model-integrity checks SHALL cover aggregate and value-object field encapsulation, the presence of a domain-event dispatch or explicit record-only declaration, and consistency between ubiquitous-language terms and domain identifiers.

#### Scenario: Layer boundary violation is rejected
- **GIVEN** source code in `domain` importing from `application`, `infrastructure`, or `presentation` (or `application` importing `infrastructure`/`presentation`, or `presentation` importing `infrastructure`)
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the violating file and dependency

#### Scenario: Inline coverage suppression and driver branching are rejected
- **GIVEN** an inline coverage ignore directive (`v8 ignore`, `istanbul ignore`, `pragma: no cover`, `#[coverage(off)]`) anywhere in source files or an `if`/`switch`/`match`/ternary branch inside `infrastructure/drivers/`
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and identifies the offending rule violation

#### Scenario: Aggregate or value-object encapsulation violation is reported
- **GIVEN** a domain aggregate or value object whose mutable state is exposed through exported/public fields in Go or Rust
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the type and field that bypass the aggregate or factory boundary

#### Scenario: Domain events without a dispatch or record-only declaration are reported
- **GIVEN** a domain aggregate that records events but the project defines neither a dispatch/outbox path nor an explicit record-only declaration
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the aggregate and the missing event lifecycle

#### Scenario: Ubiquitous-language term mismatch is reported
- **GIVEN** a term declared in `docs/domain/ubiquitous-language.md` that does not appear as a domain identifier in the source tree
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the unmatched term

#### Scenario: Implementation leakage in a changed spec fails verification
- **GIVEN** a `ddd-driven` project with schema version 2 or higher and an active change delta spec containing `ERR_ORDER_INVALID`, `Repository`, or `PostgreSQL`
- **WHEN** `ai-ddd verify --target <dir>` (or `ai-ddd verify --target <dir> --base <ref>`) runs
- **THEN** the command fails with exit code 1 and reports `[Spec Leakage] <path>:<line> '<term>' (<rule>)`

## ADDED Requirements

### Requirement: Local verification toolchain inspection command
The CLI SHALL provide `ai-ddd doctor [--target <dir>] [--dist <docker|binary|library>] [--require-all] [--json]` to probe `node`, `go`, `python`, `rust` (`cargo`), `docker`, and `playwright` headless Chromium. It MUST reject invalid `--dist` values or invalid config `distribution` values with exit code 1, warn and exit with code 0 by default, exit with code 1 under `--require-all` when any required toolchain is missing, and emit a structured JSON report when `--json` is passed.

#### Scenario: Default doctor mode reports toolchains and exits zero
- **GIVEN** a target repository on a machine that may lack one or more required toolchains
- **WHEN** `ai-ddd doctor --target <dir>` runs without `--require-all`
- **THEN** it prints the status of each probed toolchain (`OK`, `MISSING`, or `WARN`) and exits with code 0

#### Scenario: Require-all mode fails when a required toolchain is missing
- **GIVEN** at least one required toolchain (such as `go` or Playwright Chromium, or `docker` when distribution is `docker`) is absent
- **WHEN** `ai-ddd doctor --target <dir> --require-all` runs
- **THEN** it exits with code 1 and reports the missing required toolchain

#### Scenario: Invalid distribution flag is rejected
- **GIVEN** `--dist invalid` or `--dist Docker` is passed to `ai-ddd doctor`
- **WHEN** the command executes
- **THEN** it prints an unsupported distribution error and exits with code 1

#### Scenario: JSON output emits structured toolchain report
- **GIVEN** `ai-ddd doctor --target <dir> --json` is executed
- **WHEN** probing finishes
- **THEN** stdout contains JSON with `ok`, `requireAll`, `distribution`, `tools`, `missingRequired`, and `missingOptional`
