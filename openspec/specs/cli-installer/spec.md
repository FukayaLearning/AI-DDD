# cli-installer Specification

## Purpose
Defines the Node.js CLI (`ai-ddd`) that initializes new or existing git repositories with OpenSpec (`ddd-driven`), strategic DDD docs, clean 4-layer language skeletons, distribution-aware integration harnesses, and static governance verification.

## Requirements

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

### Requirement: Static architecture and coverage governance verification
The CLI SHALL provide an `ai-ddd verify --target <dir>` command that exits non-zero if layer dependency violations, inline coverage-exclusion comments, conditional branches inside `infrastructure/drivers/`, or DDD model-integrity violations are detected. Model-integrity checks SHALL cover aggregate and value-object field encapsulation, the presence of a domain-event dispatch or explicit record-only declaration, and consistency between ubiquitous-language terms and domain identifiers.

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
プラットフォームの検証（`npm run verify:examples`）は、各リファレンスサンプルに配置された `ddd-driven` スキーマ・テンプレートおよび各 AI ツール向け `ddd-workflow` スキルが、ルートの原本と内容一致することを検査し、差分があれば失敗 MUST する。

#### Scenario: Example schema diverges from the root schema
- **GIVEN** `examples/go/openspec/schemas/ddd-driven/templates/tasks.md` がルートの `schemas/ddd-driven/templates/tasks.md` と異なる
- **WHEN** `npm run verify:examples` を実行する
- **THEN** コマンドは非ゼロで終了し、差分のあるファイルと原本のパスを報告する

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
CLI は `ai-ddd roadmap --write --target <dir>` で `docs/issues/` から `docs/roadmap.md` と `docs/roadmap.ja.md` を生成 SHALL する。`ai-ddd roadmap --check --target <dir>` は roadmap と課題ファイルの整合を検査し、違反があれば終了コード 1 で失敗 SHALL する。`--json` 指定時は結果を JSON で標準出力に出力 SHALL する。`docs/issues/` が存在しない場合は検査をスキップ SHALL する。

#### Scenario: Roadmap is generated
- **GIVEN** `docs/issues/` に合意済み課題ファイルがある
- **WHEN** `ai-ddd roadmap --write --target <dir>` を実行する
- **THEN** `docs/roadmap.md` と `docs/roadmap.ja.md` が生成され、コマンドは終了コード 0 で終了する

#### Scenario: Inconsistent roadmap fails the check
- **GIVEN** `docs/issues/` に重複した課題ID がある
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、重複した ID を報告する

#### Scenario: Missing roadmap directory is skipped
- **GIVEN** `docs/issues/` を持たないプロジェクト
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査をスキップする

### Requirement: Base branch sync check for the roadmap command
`ai-ddd roadmap --check --target <dir> --base <ref>` は、現在のブランチが `<ref>` を含まない場合に終了コード 1 で失敗 SHALL する。`--base` が指定されない場合は既存の roadmap 検査のみを実行 SHALL する。対象が Git 管理下でない場合は base 検査をスキップ SHALL する。

#### Scenario: Branch behind the base fails
- **GIVEN** `feat/example` ブランチが `origin/master` の最新コミットを含んでいない
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、base ブランチの取り込みが必要であることを報告する

#### Scenario: Up-to-date branch passes
- **GIVEN** `feat/example` ブランチが `origin/master` を含む
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** コマンドは roadmap 検査を実行し、違反がなければ終了コード 0 で終了する

#### Scenario: Non-Git target skips the base check
- **GIVEN** Git 管理下でないターゲットディレクトリ
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** base 検査はスキップされ、roadmap 検査の結果のみで終了する

### Requirement: Glossary reference-integrity verification command

CLI は `ai-ddd glossary --check [--target <dir>] [--json]` を提供 SHALL する。英語版・日本語版の存在、翻訳ヘッダの有無と陳腐化、相対リンクの解決、用語ID の一致、必須用語の存在を検査し、違反があれば終了コード 1 で失敗 MUST する。`docs/glossary.md` を持たないプロジェクトでは終了コード 0 でスキップ SHALL する。`--json` は結果を JSON で標準出力に出力 SHALL する。

#### Scenario: Valid glossary passes
- **GIVEN** `docs/glossary.md` と `docs/glossary.ja.md` が整合している
- **WHEN** `ai-ddd glossary --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査した用語数を報告する

#### Scenario: Project without glossary is skipped
- **GIVEN** `docs/glossary.md` を持たない生成プロジェクト
- **WHEN** `ai-ddd glossary --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査をスキップする

#### Scenario: JSON output reports violations
- **GIVEN** 用語ID が英語版と日本語版で一致しない
- **WHEN** `ai-ddd glossary --check --target <dir> --json` を実行する
- **THEN** 標準出力に `ok: false` と違反の配列を含む JSON が出力され、終了コードは 1 になる
