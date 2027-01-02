# cli-installer Specification

## Purpose
Defines the Node.js CLI (`ai-ddd`) that initializes new or existing git repositories with OpenSpec (`ddd-driven`), strategic DDD docs, clean 4-layer language skeletons, distribution-aware integration harnesses, and static governance verification.

## Requirements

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

### Requirement: Verification evidence completeness check
The CLI SHALL provide `ai-ddd evidence --check [--change <name>] [--target <dir>] [--json]` that exits non-zero when a `[verify]` task in an active change lacks `README.md` or lacks either (`check.sh` and `result.txt`) or `review.md`. `README.md` SHALL contain `Task:`, `Commit:`, `Files:`, and `Result:` labels. The command SHALL ignore changes under `openspec/changes/archive/`.

#### Scenario: Missing evidence fails the check
- **GIVEN** a `[verify]` task in an active change with no `evidence/<task-id>/README.md`
- **WHEN** `ai-ddd evidence --check --change <name>` runs
- **THEN** the command exits with code 1 and reports the task ID and missing path

#### Scenario: Complete evidence passes the check
- **GIVEN** every `[verify]` task in the selected change has the required evidence files and labels
- **WHEN** `ai-ddd evidence --check --change <name>` runs
- **THEN** the command exits with code 0 and reports the number of verified tasks

#### Scenario: Archived changes are not checked
- **GIVEN** an archived change that predates the evidence convention
- **WHEN** `ai-ddd evidence --check` runs without `--change`
- **THEN** the archived change is ignored and does not cause a failure

### Requirement: Distributed copy drift detection
Platform verification (`npm run verify:examples`) MUST check that the `ddd-driven` schema/templates and per-AI-tool `ddd-workflow` skills distributed into each reference example match the root originals verbatim, failing if any drift exists.

#### Scenario: Example schema diverges from the root schema
- **GIVEN** `examples/go/openspec/schemas/ddd-driven/templates/tasks.md` differs from root `schemas/ddd-driven/templates/tasks.md`
- **WHEN** `npm run verify:examples` runs
- **THEN** the command exits non-zero and reports the drifted file and original path

### Requirement: Generated configuration rules are YAML-safe strings
`ai-ddd init` SHALL emit every scalar under `rules` in the generated `openspec/config.yaml` as a YAML-safe quoted string, so that rule text containing `: `, `#`, or other indicator characters is parsed as a string element rather than a mapping or comment. The generated `rules.tasks` SHALL therefore be readable by the `openspec` CLI as an array of strings.

#### Scenario: Rules containing a colon are parsed as strings
- **GIVEN** a project generated by `ai-ddd init` whose `rules.tasks` includes text such as `Order TDD strictly: ...`
- **WHEN** `openspec new change <name>` or `openspec instructions tasks --change <name> --json` runs in the generated project
- **THEN** no "Rules for 'tasks' must be an array of strings" warning is emitted and the `rules.tasks` array is applied

#### Scenario: Distributed example configurations stay YAML-safe
- **GIVEN** the reference examples under `examples/{typescript,python,go,rust}/openspec/config.yaml`
- **WHEN** `npm run verify:examples` runs
- **THEN** each example's `rules` scalars are quoted and `rules.tasks` parses as a string array, and drift is reported if any example diverges from the generator output

### Requirement: Generated project configuration carries verification evidence rules
`ai-ddd init` SHALL include the `[verify]` verification-evidence convention in the generated `openspec/config.yaml` (`rules.tasks` and `operations.apply.guidance`) and in the generated `AGENTS.md`.

#### Scenario: Generated configuration carries evidence rules
- **GIVEN** `ai-ddd init` completes for any language and distribution
- **WHEN** the generated `openspec/config.yaml` is inspected
- **THEN** `rules.tasks` and `operations.apply.guidance` include the `[verify]` tag, the `evidence/<task-id>/` layout (`README.md` with `Task:`/`Commit:`/`Files:`/`Result:`, plus `check.sh` + `result.txt` or `review.md`), the requirement to commit evidence with the task, and preservation of `evidence/` on archive

#### Scenario: Generated AGENTS.md carries evidence convention
- **GIVEN** `ai-ddd init` completes
- **WHEN** the generated `AGENTS.md` is inspected
- **THEN** it documents the `[verify]` tag, the `evidence/<task-id>/` layout, committing evidence with the task, and the `ai-ddd evidence --check` command

### Requirement: Roadmap generation and verification command
The CLI SHALL generate `docs/roadmap.md` and `docs/roadmap.ja.md` from `docs/issues/` via `ai-ddd roadmap --write --target <dir>`. `ai-ddd roadmap --check --target <dir>` SHALL check consistency between the roadmap and issue files and fail with exit code 1 on any violation. `--json` SHALL output the result as JSON to stdout. Projects without `docs/issues/` SHALL be skipped.

#### Scenario: Roadmap is generated
- **GIVEN** `docs/issues/` contains agreed issue files
- **WHEN** `ai-ddd roadmap --write --target <dir>` runs
- **THEN** `docs/roadmap.md` and `docs/roadmap.ja.md` are generated and the command exits with code 0

#### Scenario: Inconsistent roadmap fails the check
- **GIVEN** `docs/issues/` contains duplicate issue IDs
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the duplicate ID

#### Scenario: Missing roadmap directory is skipped
- **GIVEN** a project without `docs/issues/`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command exits with code 0 and skips the check

### Requirement: Base branch sync check for the roadmap command
`ai-ddd roadmap --check --target <dir> --base <ref>` SHALL fail with exit code 1 if the current branch does not contain `<ref>`. When `--base` is omitted, only existing roadmap checks SHALL run. When the target is not under Git control, the base check SHALL be skipped.

#### Scenario: Branch behind the base fails
- **GIVEN** branch `feat/example` does not contain the latest commit of `origin/master`
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` runs
- **THEN** the command fails with exit code 1 and reports that the base branch must be merged

#### Scenario: Up-to-date branch passes
- **GIVEN** branch `feat/example` contains `origin/master`
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` runs
- **THEN** the command runs roadmap checks and exits with code 0 when no violations exist

#### Scenario: Non-Git target skips the base check
- **GIVEN** a target directory not under Git control
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` runs
- **THEN** the base check is skipped and the command exits based solely on the roadmap check

### Requirement: Glossary reference-integrity verification command

The CLI SHALL provide `ai-ddd glossary --check [--target <dir>] [--json]`. It MUST verify the presence of English and Japanese glossaries, presence and freshness of the translation header, resolution of relative links, parity of term IDs, and presence of required terms, failing with exit code 1 on any violation. Projects without `docs/glossary.md` SHALL be skipped with exit code 0. `--json` SHALL emit the result as JSON to stdout.

#### Scenario: Valid glossary passes
- **GIVEN** `docs/glossary.md` and `docs/glossary.ja.md` are consistent
- **WHEN** `ai-ddd glossary --check --target <dir>` runs
- **THEN** the command exits with code 0 and reports the number of checked terms

#### Scenario: Project without glossary is skipped
- **GIVEN** a generated project without `docs/glossary.md`
- **WHEN** `ai-ddd glossary --check --target <dir>` runs
- **THEN** the command exits with code 0 and skips the check

#### Scenario: JSON output reports violations
- **GIVEN** term IDs differ between the English and Japanese glossaries
- **WHEN** `ai-ddd glossary --check --target <dir> --json` runs
- **THEN** JSON with `ok: false` and a violations array is printed to stdout and exit code is 1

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

### Requirement: Base branch initialization and Git policy configuration
`ai-ddd init` SHALL accept `--base-branch <name>` (and prompt interactively using the detected Git default branch, falling back to `master` outside Git) and persist `git: { baseBranch, mergeMethod, mergeCommitSubjectFormat }` in `ai-ddd.config.json`. `loadProjectConfig` MUST validate `git.baseBranch` and `git.mergeMethod` (`merge`, `squash`, or `rebase`) while providing backward-compatible defaults when `git` is omitted.

#### Scenario: Non-interactive init persists explicit base branch
- **GIVEN** a target directory initialized with `ai-ddd init --base-branch main --yes`
- **WHEN** `ai-ddd.config.json` is loaded
- **THEN** `config.git.baseBranch` is `"main"`, `config.git.mergeMethod` is `"merge"`, and the subject format includes `ISS-<NNNN>-<TYPE>` and `Change: <change>`

#### Scenario: Invalid base branch or merge method is rejected
- **GIVEN** `--base-branch "bad branch"` or `ai-ddd.config.json` with `git.mergeMethod: "fast-forward"`
- **WHEN** `ai-ddd init` or `loadProjectConfig` runs
- **THEN** validation fails with a clear error message

#### Scenario: Existing config without git section keeps safe defaults
- **GIVEN** an existing `ai-ddd.config.json` without a `git` field
- **WHEN** `loadProjectConfig` parses it
- **THEN** `config.git.baseBranch` defaults to `"master"` and `config.git.mergeMethod` defaults to `"merge"`

### Requirement: Config-driven base branch defaults across CLI commands
`ai-ddd pr-scope` and `ai-ddd loop init` SHALL default their base branch to `config.git.baseBranch` when `--base` is omitted (using `origin/<baseBranch>` for `pr-scope` and `<baseBranch>` for `loop init`), falling back to `master` when no config exists. Generated `openspec/config.yaml` and `AGENTS.md` MUST record the configured base branch and merge-commit policy.

#### Scenario: Loop init inherits configured base branch
- **GIVEN** a repository with `ai-ddd.config.json` setting `git.baseBranch: "main"`
- **WHEN** `ai-ddd loop init --run-id demo --mode HOTL --unit epic/demo` runs without `--base`
- **THEN** `state.json` records `baseBranch: "main"`

#### Scenario: Generated AGENTS.md documents merge commit policy
- **GIVEN** a project initialized with `ai-ddd init --base-branch main --yes`
- **WHEN** the generated `AGENTS.md` and `openspec/config.yaml` are inspected
- **THEN** both reference `main` as the base branch, recommend merge commits over squash merges, and include the `ISS-<NNNN>-<TYPE>` and `Change:` subject convention

### Requirement: Docs verification profile, link checking, and agent-doc parity
`ai-ddd verify` SHALL accept `--profile <ddd|docs>` (overriding `verification.profile` in config). Under the `docs` profile, it MUST run translation checks, glossary checks, roadmap checks, evidence checks, relative link/anchor checks across `README`/`docs`/`openspec/specs`/`examples` (reporting `<file>:<line>`), and `AGENTS.md`/`CLAUDE.md` parity checks (ignoring line 1 translation headers for `.ja.md`).

#### Scenario: Broken relative doc link fails with file and line
- **GIVEN** a Markdown file under `docs/` with a broken relative link on line 5
- **WHEN** `ai-ddd verify --profile docs --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Broken Doc Link]` with the file path and line `5`

#### Scenario: AGENTS.md and CLAUDE.md drift fails verification
- **GIVEN** `AGENTS.md` differs from `CLAUDE.md`
- **WHEN** `ai-ddd verify --profile docs --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Agent Doc Drift]`

### Requirement: Evidence check skips cleanly when no active changes exist
When `--change` is omitted and no active OpenSpec change exists under `openspec/changes/` (excluding `archive/`), `ai-ddd evidence --check` MUST exit with code 0, return `skipped: true` in JSON output, and print a `SKIP:` message logging the skip.

#### Scenario: Zero active changes skips evidence check with log
- **GIVEN** a repository with no active changes under `openspec/changes/`
- **WHEN** `ai-ddd evidence --check --target <dir>` runs
- **THEN** it exits with code 0 and prints a `SKIP:` line stating no active changes were found

### Requirement: Traceability matrix freshness verification
When `docs/traceability/matrix.md` exists in a `ddd-driven` project, `ai-ddd verify` MUST verify that its contents match the freshly rendered traceability matrix and fail with `[Stale Traceability Matrix]` when outdated.

#### Scenario: Stale traceability matrix fails verification
- **GIVEN** a `ddd-driven` project where `docs/traceability/matrix.md` differs from the rendered matrix
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** it fails with exit code 1 and reports `[Stale Traceability Matrix]`

### Requirement: Review feedback CLI and verifier integration
The CLI SHALL expose `ai-ddd review <finding|perspective|consolidate|resolve|check>` (and `ai-ddd review --check`). `verifyProject` MUST invoke `checkReviews` in both `docs` and `ddd` profiles, skipping cleanly when no review-feedback records exist.

#### Scenario: Verifier invokes checkReviews cleanly across profiles
- **GIVEN** a repository with no review-feedback records or with a closed verified record
- **WHEN** `ai-ddd verify --profile docs` or `ai-ddd verify --target <dir>` runs
- **THEN** verification succeeds, while an open review record causes verification to fail

### Requirement: Evidence CLI index and reproduce flags
`ai-ddd evidence` SHALL support `--index --change <name>` to write `openspec/changes/<name>/evidence/index.md` and `--check --reproduce` to opt into re-executing `check.sh` scripts, reporting skip reasons when optional toolchains are missing.

#### Scenario: CLI generates index and runs reproduce check
- **GIVEN** an active change with completed `[verify]` task evidence
- **WHEN** `ai-ddd evidence --index --change <name>` and `ai-ddd evidence --check --change <name> --reproduce` run
- **THEN** `evidence/index.md` is generated and both commands exit with code 0 when results match
