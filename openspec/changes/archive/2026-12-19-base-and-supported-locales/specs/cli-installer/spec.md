## MODIFIED Requirements

### Requirement: Interactive and non-interactive project initialization
The CLI SHALL provide an `ai-ddd init` command supporting interactive prompts and non-interactive flags (`--target`, `--name`, `--context`, `--context-code`, `--lang`, `--dist`, `--base-locale`, `--supported-locales`, legacy `--locale`, `--tools`, `--global-schema`, `--yes`) for `typescript`, `python`, `go`, or `rust`, distribution mode `docker`, `binary`, or `library`, a required base locale (default `en`), and zero or more optional supported locales.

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
