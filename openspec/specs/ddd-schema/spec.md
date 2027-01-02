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
The `ddd-driven` schema SHALL define a 5-stage artifact graph: `proposal`, `specs`, `design`, `test-plan`, and `tasks`. `test-plan` MUST depend on `specs` and `design`, and `tasks` MUST depend on `specs`, `design`, and `test-plan`. Strategic/tactical DDD and test planning requirements are embedded into artifact instructions and templates. The `design` instruction and template MUST require documenting aggregate encapsulation, Factory create vs. reconstitute separation, Entity identity equality, Value Object immutability and self-validation, domain-event lifecycle, and eventual consistency strategy across aggregates.

#### Scenario: Schema validates cleanly with OpenSpec CLI
- **GIVEN** the schema in `schemas/ddd-driven/` or a target repository's `openspec/schemas/ddd-driven/`
- **WHEN** `openspec schema validate ddd-driven` runs
- **THEN** OpenSpec reports the schema and all 5 templates (`proposal.md`, `spec.md`, `design.md`, `test-plan.md`, `tasks.md`) as valid

#### Scenario: Artifact dependency order includes test planning
- **GIVEN** a new change created with `ddd-driven`
- **WHEN** `openspec status --change <name> --json` runs
- **THEN** `test-plan` depends on `specs` and `design`, and `tasks` depends on `specs`, `design`, and `test-plan`

#### Scenario: Design template demands tactical model integrity
- **GIVEN** the `ddd-driven` `design.md` template and instruction
- **WHEN** authoring a new change design
- **THEN** fields exist for aggregate boundaries and encapsulation, Factory create/reconstitute separation, Entity identity, Value Object self-validation, event dispatch/clearing, and compensation/eventual consistency policy

### Requirement: Schema versioning
The `ddd-driven` schema SHALL increment its version number on incompatible artifact-graph or template changes (currently version `4`). `ai-ddd verify` SHALL emit a warning when a target project's deployed schema version is older than the CLI's bundled version.

#### Scenario: Outdated schema copy in a target project
- **GIVEN** a target project with schema `version: 3` or lower
- **WHEN** `ai-ddd verify --target <dir>` runs with bundled schema `version: 4`
- **THEN** a warning reports the outdated schema version and how to update via `ai-ddd install-schema`

### Requirement: Language, structure, and traceability conventions in templates
`ddd-driven` templates and the `ddd-workflow` skill SHALL document base-language (`locale.base`) authoring plus derived translations for `locale.supported`, the 4-layer tactical-pattern × aggregate subfolder layout (`domain/{entities,value_objects,services,repositories,shared}`, `application/{services,ports,dtos}`, `infrastructure/{repositories,gateways,mappers,drivers}`, `presentation/{controllers,views,i18n}`), and `REQ`/`SCN`/`UT`/`IT` ID notation. They MUST also instruct matching internal aggregate element classification (such as `OrderLine` as Entity vs. Value Object) between UL and code, and keeping specs free of internal class names, error codes, framework names, and SQL/HTTP details.

#### Scenario: Templates show identifier notation
- **GIVEN** `spec.md`, `design.md`, and `test-plan.md` templates generated from the `ddd-driven` schema
- **WHEN** inspecting the templates
- **THEN** they include examples of `### Requirement: REQ-<CTX>-<NNN> ...`, `#### Scenario: SCN-<CTX>-<NNN>-<NN> ...`, `UT-<CTX>-<NNN>`, and `IT-<CTX>-<NNN>`, along with the tactical-pattern folder layout convention

#### Scenario: Specification template forbids implementation leakage
- **GIVEN** the `ddd-driven` `spec.md` template and instruction
- **WHEN** authoring a capability spec
- **THEN** it instructs describing observable behavior in domain vocabulary without internal class names, error codes, framework names, or SQL/HTTP details

#### Scenario: Templates and skill document base and supported locale rules
- **GIVEN** `ddd-driven` templates, `schema.yaml`, and `skills/ddd-workflow/SKILL.md`
- **WHEN** checking localization conventions
- **THEN** they document authoring `locale.base` first, derived translations under `i18n/<locale>/` and `<basename>.<locale>.md` for every locale in `locale.supported`, `presentation/i18n/` catalogs (defaulting to `locale.base`), and `presentation/i18n/translations.lock.json` hash updates via `ai-ddd i18n stamp`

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

### Requirement: Provisional external specifications section in design template
The `ddd-driven` `design.md` template SHALL include a `## Provisional External Specifications` section documenting provisional behavioral config keys, precedence (`env > config > default`), startup effect, `presentation/i18n/` UI copy boundary, TODO IDs, and cleanup resolution, while keeping schema version `4`.

#### Scenario: Design template includes provisional specifications section
- **GIVEN** `schemas/ddd-driven/templates/design.md` and synchronized example copies
- **WHEN** inspecting the template and `schema.yaml`
- **THEN** `design.md` contains `## Provisional External Specifications` and `schema.yaml` remains version `4`
