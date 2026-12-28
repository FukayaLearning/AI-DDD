# toolchain-doctor Specification

## Purpose
Detect missing local verification toolchains before CI by inspecting required language runtimes, distribution-conditional Docker, and Playwright headless Chromium via `ai-ddd doctor` and pre-test checks.

## Requirements

### Requirement: Prerequisite toolchain and Playwright Chromium probing
`inspectToolchains` SHALL probe `node`, `go`, `python` (`python3` then `python`), `rust` (`cargo`), `docker`, and `playwright` via `findPlaywrightChromium`, marking language runtimes and `playwright` as `required: true`. `findPlaywrightChromium` MUST resolve Chromium from environment overrides and cache directories in reverse-sorted order. Missing Playwright MUST show an actionable Chromium message rather than `npx not found`.

#### Scenario: Missing required language or Playwright toolchains are listed
- **GIVEN** only `node` is available and Playwright Chromium is absent
- **WHEN** `inspectToolchains` runs with `requireAll: false`
- **THEN** `ok` is `true`, `missingRequired` contains `["go", "python", "rust", "playwright"]`, `missingOptional` includes `"docker"`, and the formatted report shows `Playwright Chromium not found` rather than `npx not found`

#### Scenario: Playwright Chromium resolves from environment override or cache directories
- **GIVEN** a Chromium binary exists at `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, under `PLAYWRIGHT_BROWSERS_PATH` (when set and not `"0"`), `~/.cache/ms-playwright`, or `~/Library/Caches/ms-playwright`
- **WHEN** `findPlaywrightChromium` runs
- **THEN** it returns the first matching executable path in that precedence order (reverse-sorted within cache directories), or `null` when none exists

### Requirement: Distribution-aware Docker requirement and config resolution
`inspectToolchains` MUST mark `docker` as `required: true` only when resolved `distribution` is `"docker"`. When omitted, `distribution` SHALL resolve from `ai-ddd.config.json` (`distribution` or `project.distribution`), falling back to `Distribution:` in `openspec/config.yaml`. Valid values MUST be restricted to `docker`, `binary`, and `library`; invalid explicit or configured values MUST fail with an error.

#### Scenario: Docker is required only when distribution is docker
- **GIVEN** all language toolchains and Playwright Chromium are available but Docker is absent
- **WHEN** `inspectToolchains` runs with `requireAll: true` for `distribution` unset, `"library"`, `"binary"`, and `"docker"`
- **THEN** it succeeds for unset, `"library"`, and `"binary"`, and fails with `missingRequired: ["docker"]` for `"docker"`

#### Scenario: Distribution resolves from ai-ddd.config.json or falls back to openspec/config.yaml
- **GIVEN** a target directory with `distribution: "docker"` in `ai-ddd.config.json`, or without it in JSON but with `Distribution: docker` in `openspec/config.yaml`
- **WHEN** `inspectToolchains` runs with `distribution` omitted
- **THEN** it resolves `distribution` as `"docker"` and requires Docker

#### Scenario: Unsupported distribution value is rejected
- **GIVEN** an invalid distribution value (such as `"dokcer"`, `"Docker"`, or `"invalid"`) passed to `buildProjectConfig`, stored in `ai-ddd.config.json`, or passed to `inspectToolchains`
- **WHEN** validation executes
- **THEN** an unsupported or invalid distribution error is raised

### Requirement: Pre-test toolchain parity check in test runner
`tests/run-all.mjs` SHALL execute `inspectToolchains` before running test suites. By default it MUST print the toolchain report and warn on missing required toolchains without failing; when invoked with `--require-all`, it MUST fail immediately with exit code 1 if any required toolchain is missing.

#### Scenario: Default test run warns on missing required toolchains
- **GIVEN** a required toolchain is missing locally
- **WHEN** `tests/run-all.mjs` runs without `--require-all`
- **THEN** it prints the toolchain report and a warning mentioning `--require-all` and proceeds to run tests

#### Scenario: Require-all test run fails immediately on missing required toolchains
- **GIVEN** a required toolchain is missing in CI or locally
- **WHEN** `tests/run-all.mjs --require-all` runs
- **THEN** it prints `FAIL: Missing required toolchains: ...` and exits with code 1 before running test suites
