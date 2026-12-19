# ddd-schema Specification

## Purpose
Defines the `ddd-driven` OpenSpec custom schema, templates, strategic DDD documentation layout, and multi-agent role separation rules for 1-repository-1-Bounded-Context development.

## Requirements

### Requirement: Strategic DDD knowledge management
The `ddd-driven` schema SHALL organize specifications under `openspec/specs/<bounded-context>/<capability>/spec.md` for a single Bounded Context per repository and require synchronization with `docs/domain/ubiquitous-language.md` and `docs/domain/context-map.md`. It SHALL also require each repository to identify its Core Domain, distinguish Generic/Supporting Subdomains, and record distillation decisions, and SHALL define Shared Kernel as a model subset shared between Bounded Contexts rather than as an intra-context utility folder. The schema SHALL state that "1 Repository = 1 Bounded Context" is a platform convention, not a universal DDD rule.

#### Scenario: Cross-repository integration remains explicitly deferred
- **GIVEN** a project initialized with `ddd-driven`
- **WHEN** inspecting `docs/domain/context-map.md`
- **THEN** external repository integration protocols are recorded as `T.B.D.` while internal context boundaries and ports are documented

#### Scenario: Core Domain and distillation are recorded
- **GIVEN** a `ddd-driven` project with domain documentation
- **WHEN** the proposal and design artifacts are authored
- **THEN** they identify the Core Domain, classify external contexts as Generic or Supporting Subdomains where applicable, and record the distillation rationale in `docs/domain/context-map.md`

#### Scenario: Shared Kernel is defined as a cross-context agreement
- **GIVEN** the `ddd-driven` schema, design template, and `ddd-workflow` skill
- **WHEN** they describe `domain/shared/`
- **THEN** they describe it as shared in-context code, while Shared Kernel is defined as a model subset agreed between Bounded Contexts

### Requirement: Mandatory C1 governance and multi-agent 3-role workflow
The `ddd-driven` schema SHALL enforce explicit identification of unit-test exclusions (`infrastructure/drivers/` and `main` only), 100% C1 branch coverage outside exclusions, `Result<T, E>` error modeling, and a 3-role multi-agent workflow (main agent for consistent design/implementation, lightweight execution subagent for build/test/coverage, and zero-context independent high-capability subagent for review).

#### Scenario: Design template documents test exclusions and tactical artifacts
- **GIVEN** a change created under `ddd-driven`
- **WHEN** `design.md`, `test-plan.md`, and `tasks.md` are generated from schema templates
- **THEN** `design.md` includes sections for Domain Model, 4-Layer Architecture with module layout, Infrastructure 3-part separation, and Unit-Test Exclusions, `test-plan.md` includes Test Scope, Test Levels, Environment, Entry/Exit Criteria, Abnormal-Path Checklist, and Test Case Delta, and `tasks.md` sequences Test Specification authoring, Domain TDD, Infrastructure abnormal-path TDD, Application Scenario TDD, Presentation Mock+Browser TDD, Integration Test, Traceability Check, Translation Sync, and Zero-Context Review

### Requirement: Git branch and per-task commit workflow during apply
When the target project is under Git version control, the `ddd-driven` schema and `ddd-workflow` skill SHALL instruct `openspec-apply` to consult the user on working-branch creation and commit post-propose planning artifacts before the first task, and create one commit per completed task; non-Git projects SHALL omit these Git steps.

#### Scenario: Git workflow applies only to Git-managed repositories
- **GIVEN** a change ready for `openspec-apply` under the `ddd-driven` schema
- **WHEN** evaluating Git management instructions before and during task execution
- **THEN** Git-managed repositories prompt for branch creation and commit post-propose artifacts first followed by one commit per completed task, while non-Git repositories skip Git operations

### Requirement: Default OpenSpec skill routing via AGENTS.md
The repository root and `ai-ddd init` generated projects SHALL provide an `AGENTS.md` instruction file that translates change requests into OpenSpec skill workflows (`openspec-explore`, `openspec-propose`, `openspec-update-change`, `openspec-apply-change`, `openspec-sync-specs`, `openspec-archive-change`) by default, permitting direct file edits only when the user explicitly instructs to omit OpenSpec.

#### Scenario: Direct edits require explicit OpenSpec opt-out
- **GIVEN** a repository containing the generated or root `AGENTS.md`
- **WHEN** a user requests a code or documentation change without naming an OpenSpec skill or explicitly opting out
- **THEN** the agent routes the request through the matching OpenSpec skill workflow and performs direct file edits without OpenSpec only upon an explicit user opt-out instruction

### Requirement: Five-stage DDD-enriched OpenSpec schema with test planning
`ddd-driven` スキーマは `proposal`、`specs`、`design`、`test-plan`、`tasks` の 5 段階成果物グラフを定義 SHALL する。`test-plan` は `specs` と `design` に依存し、`tasks` は `specs`・`design`・`test-plan` に依存 MUST する。DDD の戦略・戦術要件と試験計画要件を成果物の instruction とテンプレートに組み込む。`design` instruction とテンプレートは、集約のカプセル化、Factory の新規生成と再構築の分離、Entity の同一性比較、値オブジェクトの不変性と自己検証、ドメインイベントのライフサイクル、および集約をまたぐ整合性の結果整合方針を必須項目として含め MUST する。

#### Scenario: Schema validates cleanly with OpenSpec CLI
- **GIVEN** `schemas/ddd-driven/` またはターゲットリポジトリの `openspec/schemas/ddd-driven/` にあるスキーマ
- **WHEN** `openspec schema validate ddd-driven` を実行する
- **THEN** OpenSpec はスキーマと 5 つのテンプレート（`proposal.md`、`spec.md`、`design.md`、`test-plan.md`、`tasks.md`）を有効と報告する

#### Scenario: Artifact dependency order includes test planning
- **GIVEN** `ddd-driven` で作成した新規変更
- **WHEN** `openspec status --change <name> --json` を実行する
- **THEN** `test-plan` の依存は `specs` と `design`、`tasks` の依存は `specs`・`design`・`test-plan` として報告される

#### Scenario: Design template demands tactical model integrity
- **GIVEN** `ddd-driven` の `design.md` テンプレートと instruction
- **WHEN** 新しい変更の設計を作成する
- **THEN** 集約の境界とカプセル化、Factory の生成/再構築分離、Entity 同一性、値オブジェクトの自己検証、イベントの発行・クリア、および補償/結果整合の方針を記述する欄が存在する

### Requirement: Schema versioning
`ddd-driven` スキーマは互換性のない成果物グラフ・テンプレート変更のたびにバージョン番号を増分 SHALL し、本変更でバージョン `4` とする。`ai-ddd verify` はターゲットに配置されたスキーマのバージョンが CLI 同梱版より古い場合に警告 SHALL する。

#### Scenario: Outdated schema copy in a target project
- **GIVEN** スキーマ `version: 3` 以下が配置されたターゲットプロジェクト
- **WHEN** CLI 同梱スキーマが `version: 4` の `ai-ddd verify --target <dir>` を実行する
- **THEN** 古いスキーマバージョンと `ai-ddd install-schema` による更新方法が警告として出力される

### Requirement: Language, structure, and traceability conventions in templates
`ddd-driven` のテンプレートと `ddd-workflow` スキルは、基調言語（`locale.base`）文書＋サポート言語（`locale.supported`）派生翻訳の作成規約、4 層の戦術的パターン別×集約サブフォルダ細分化規約（`domain/{entities,value_objects,services,repositories,shared}`、`application/{services,ports,dtos}`、`infrastructure/{repositories,gateways,mappers,drivers}`、`presentation/{controllers,views,i18n}`）、および `REQ`/`SCN`/`UT`/`IT` の ID 記法を明示 SHALL する。さらに、`OrderLine` のような集約内部要素を Entity と Value Object のどちらとしてモデル化するかを UL とコードで一致させ、仕様には内部クラス名・エラーコード・フレームワーク名・SQL/HTTP 詳細を記載しない規約を明示 MUST する。

#### Scenario: Templates show identifier notation
- **GIVEN** `ddd-driven` スキーマで生成した `spec.md`、`design.md`、および `test-plan.md` のテンプレート
- **WHEN** テンプレートを参照する
- **THEN** `### Requirement: REQ-<CTX>-<NNN> ...`、`#### Scenario: SCN-<CTX>-<NNN>-<NN> ...`、`UT-<CTX>-<NNN>`、`IT-<CTX>-<NNN>` の記法例と、戦術的パターン別フォルダ構成規約が含まれる

#### Scenario: Specification template forbids implementation leakage
- **GIVEN** `ddd-driven` の `spec.md` テンプレートと instruction
- **WHEN** capability の仕様を作成する
- **THEN** ドメイン語彙で観測可能な振る舞いを記述し、内部クラス名・エラーコード・フレームワーク名・SQL/HTTP 詳細を記載しないよう指示される

#### Scenario: Templates and skill document base and supported locale rules
- **GIVEN** `ddd-driven` のテンプレート、`schema.yaml`、および `skills/ddd-workflow/SKILL.md`
- **WHEN** ローカライズ規約を参照する
- **THEN** `locale.base`（基調言語）の文書を先に作成し、`locale.supported` の各言語について `i18n/<locale>/` および `<basename>.<locale>.md` の派生翻訳と `presentation/i18n/` カタログ（既定表示は `locale.base`）、および Web UI カタログ向けの `presentation/i18n/translations.lock.json` と `ai-ddd i18n stamp` によるハッシュ更新規約が記載される

### Requirement: Verification evidence convention in schema and project configuration
The `ddd-driven` schema, its `tasks.md` template, and the `ddd-workflow` skill SHALL mark tasks that assert verification results with `[verify]` and require `openspec/changes/<change>/evidence/<task-id>/` containing `README.md` plus `check.sh`/`result.txt` or `review.md`. Both the root `spec-driven` project and every project generated by `ai-ddd init` SHALL record the same rule in `openspec/config.yaml` and surface it in the generated `AGENTS.md`. Evidence SHALL be committed with the task and preserved unchanged when the change is archived.

#### Scenario: Tasks template shows verify tag and evidence layout
- **GIVEN** the `ddd-driven` `tasks.md` template and instruction
- **WHEN** a change's tasks are authored
- **THEN** verification tasks use the `- [ ] <id> [verify] ...` form and the template names `evidence/<task-id>/README.md`, `check.sh`, `result.txt`, and `review.md` as required outputs

#### Scenario: Root project configuration enforces evidence
- **GIVEN** the root `spec-driven` project's `openspec/config.yaml`
- **WHEN** `openspec-apply-change` executes a `[verify]` task
- **THEN** the project rules and apply guidance require the evidence directory, the task commit reference, and a reproducible `check.sh` or a per-file `review.md`

#### Scenario: Generated project receives the same evidence convention
- **GIVEN** a project created by `ai-ddd init` with the `ddd-driven` schema
- **WHEN** its `openspec/config.yaml` and `AGENTS.md` are compared with the root project's convention
- **THEN** they record the same `[verify]` tag, `evidence/<task-id>/` layout, README labels, commit-with-task rule, archive preservation, and `ai-ddd evidence --check` command
