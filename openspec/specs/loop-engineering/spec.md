# loop-engineering Specification

## Purpose

Define first-class HITL, HOTL, and HOOTL review modes and execution profiles, dedicated multi-agent loop skills, deterministic loop state and checkpoint management, unified structured reporting with PR metadata labels, and platform glossary registration.

## Requirements

### Requirement: First-class review modes and execution profiles
The platform MUST define `HITL`, `HOTL`, and `HOOTL` as first-class review modes with distinct work units, review boundaries, and human responsibilities. Mode selection MUST be determined by the invoked skill and work unit (`openspec-propose` for `HITL`, `loop-hotl` for `HOTL`, and `loop-hootl` for `HOOTL`).

#### Scenario: HITL mode maps to single-change review
- **GIVEN** a developer invokes the standard OpenSpec workflow for one change
- **WHEN** the execution profile is recorded
- **THEN** the review mode is `HITL` and the review boundary is that single change

#### Scenario: HOTL mode maps to EPIC or release batch review
- **GIVEN** a developer invokes the `loop-hotl` skill for an EPIC or release batch
- **WHEN** the execution profile is initialized
- **THEN** the review mode is `HOTL`, initial goal alignment is performed with the human, and human review occurs at the batch boundary

#### Scenario: HOOTL mode maps to autonomous parent-goal execution
- **GIVEN** a developer invokes the `loop-hootl` skill for an autonomous parent goal
- **WHEN** the execution profile is initialized
- **THEN** the review mode is `HOOTL` and the human observes issue intake, completion, and exceptions

### Requirement: Dedicated loop skills and multi-agent distribution
The platform MUST provide dedicated `loop-hotl` and `loop-hootl` skills alongside existing OpenSpec skills without replacing them. Both skills MUST be installed in the root repository and deployed by `ai-ddd init` to all selected AI tool skill directories (`.agents/skills/`, `.claude/skills/`, `.github/skills/`, and `.hermes/skills/`), and synchronized across `examples/*` with zero drift.

#### Scenario: Project initialization deploys loop skills to selected tools
- **GIVEN** a new project initialized with `ai-ddd init --tools antigravity,claude,hermes,github-copilot`
- **WHEN** initialization finishes
- **THEN** `ddd-workflow`, `loop-hotl`, and `loop-hootl` `SKILL.md` files exist under each selected tool's skill directory

#### Scenario: Drift check detects out-of-sync loop skills
- **GIVEN** an example repository has a modified or missing `loop-hotl/SKILL.md` or `loop-hootl/SKILL.md`
- **WHEN** `node scripts/check-drift.mjs` runs
- **THEN** the script exits with code 1 and reports the drifted or missing skill file

### Requirement: Deterministic loop state and checkpoint management
The CLI MUST provide `ai-ddd loop init`, `ai-ddd loop checkpoint`, `ai-ddd loop report`, and `ai-ddd loop check` to deterministically manage loop state under `docs/loops/<run-id>/state.json`. State records MUST capture `runId`, `mode`, `reviewUnit`, `branch`, `baseBranch`, `status`, `changes`, `provisionalTodos`, `risks`, and `checkpoints` so multi-change loops can resume across session boundaries.

#### Scenario: Initializing a loop run creates valid state
- **GIVEN** a valid `run-id`, review mode (`HITL`, `HOTL`, or `HOOTL`), review unit, branch, and base branch
- **WHEN** `ai-ddd loop init --run-id <id> --mode <mode> --unit <unit>` runs
- **THEN** `docs/loops/<run-id>/state.json` is created with status `active` and empty tracking lists

#### Scenario: Recording a checkpoint updates loop progress
- **GIVEN** an initialized loop run at `docs/loops/<run-id>/state.json`
- **WHEN** `ai-ddd loop checkpoint --run-id <id> --change <name> --status <status>` runs
- **THEN** the change entry and a timestamped checkpoint are appended or updated in `state.json`

#### Scenario: Invalid mode or malformed state fails validation
- **GIVEN** an invalid `--mode` value or a `state.json` missing required fields
- **WHEN** `ai-ddd loop init` or `ai-ddd loop check` runs
- **THEN** the command exits with code 1 and reports the specific validation error

### Requirement: Unified structured report and PR metadata labels
`ai-ddd loop report` MUST generate `docs/loops/<run-id>/report.md` from `state.json` containing included changes, specification diff summary, provisional decisions/TODOs, verification evidence links, product behavior summary, issue-flow summary, and open risks, aligned with `docs/reviews/` conventions. It MUST also emit PR metadata labels (`Mode: <HITL|HOTL|HOOTL>` and `Review-Unit: <unit>`) for PR descriptions.

#### Scenario: Generating a HOTL batch report produces all required sections
- **GIVEN** a loop run with recorded changes, provisional TODOs, risks, and checkpoints
- **WHEN** `ai-ddd loop report --run-id <id>` runs
- **THEN** `docs/loops/<run-id>/report.md` is generated containing all required sections and the PR metadata labels `Mode:` and `Review-Unit:`

#### Scenario: Report check passes when state and report are consistent
- **GIVEN** a repository with valid `docs/loops/<run-id>/state.json` and generated `report.md`
- **WHEN** `ai-ddd loop check --target .` runs
- **THEN** the command exits with code 0 and reports a PASS summary

### Requirement: Platform glossary registration for loop engineering terms
The platform glossary (`docs/glossary.md` and `docs/glossary.ja.md`) MUST define `Loop Engineering`, `HITL`, `HOTL`, `HOOTL`, `Execution Profile`, `Batch Branch`, and `Provisional Specification` with synchronized translation headers.

#### Scenario: Glossary check passes with new loop engineering terms
- **GIVEN** the 7 new platform meta terms are added to `docs/glossary.md` and `docs/glossary.ja.md` and the Japanese sibling is re-stamped
- **WHEN** `ai-ddd glossary --check --target .` runs
- **THEN** the command exits with code 0 with zero missing or stale translation errors

### Requirement: GitFlow branch strategy, incremental sync, and HOOTL merge authority
The platform MUST configure and document GitFlow-style branch progression (`feature/*` -> `develop` -> `release/*` -> `<baseBranch>`), designating `release` as the final `HOTL` human review unit and `epic/*` as internal integration. `loop-hotl` MUST run `openspec sync` per feature before merging into EPIC/release. HOOTL base-branch merges MUST follow the configured `git.hootlMergePolicy` with strict automated checks and audit logging.

#### Scenario: Git policy and loop skills describe GitFlow release review unit
- **GIVEN** `docs/git-policy.md`, `skills/loop-hotl/SKILL.md`, and `skills/loop-hootl/SKILL.md`
- **WHEN** the documents are inspected
- **THEN** they designate `develop` as the source for `release` branches, `release` as the final human review unit, per-feature `openspec sync` timing, and `git.hootlMergePolicy` as the single source of truth for HOOTL merge authority

### Requirement: Independent review cycles and loop exit criteria
The loop engine SHALL track independent-subagent review/fix cycles via `recordReviewCycle` (incrementing `iterations` and per-change retry counts) and evaluate exit via `evaluateExitCriteria`. A loop MUST exit only when deterministic checks pass, blocking review findings equal zero, and reports are complete.

#### Scenario: Exit blocked until all criteria hold
- **GIVEN** `deterministicPassed: true`, `blockingFindings: 1`, and `reportComplete: true`
- **WHEN** `evaluateExitCriteria` runs
- **THEN** it returns `canExit: false` with a reason identifying remaining blocking findings

### Requirement: Mode-specific merge authority helper
`getMergeAuthority` SHALL serve as the single helper enforcing `ISS-0057#4`: `HITL` requires human merge for every change; `HOTL` permits AI merge into internal feature/EPIC branches while requiring human approval for release/base branches; `HOOTL` permits AI merge to base only when `git.hootlMergePolicy.enabled` is true with strict CI enabled.

#### Scenario: Merge authority respects mode and target branch
- **GIVEN** default config (`git.hootlMergePolicy.enabled: false`)
- **WHEN** `getMergeAuthority` evaluates `HITL`, `HOTL` (on `epic/foo` vs `master`), and `HOOTL` (on `master`)
- **THEN** `HITL` requires human, `HOTL` allows AI on `epic/foo` and requires human on `master`, and `HOOTL` blocks autonomous base merge until enabled

### Requirement: Run budgets, kill switch, and safe rollback
The platform SHALL support configurable `loop` budgets (`maxChanges`, `maxIterations`, `maxRetriesPerChange`) and a repository pause/kill switch (file or env var) checked by `evaluateLoopGuard` and toggled by `setKillSwitch`. `planRollback` SHALL produce a non-destructive `git revert` plan, optionally execute it, and append an audit entry to `state.rollbacks` and the audit JSONL log.

#### Scenario: Guard blocks paused runs or exceeded budgets
- **GIVEN** an active loop run with either the pause file present, `AI_DDD_LOOP_PAUSE=1`, or `iterations` exceeding `maxIterations`
- **WHEN** `evaluateLoopGuard` runs
- **THEN** it returns `allowed: false` with clear reasons naming the active block

### Requirement: HOOTL sub-issue guardrail command
The CLI SHALL provide `ai-ddd loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text>` invoking `checkSubIssueCreation` with optional `--max-per-parent` and `--max-per-loop` thresholds, exiting non-zero when creation is blocked or must escalate. `skills/loop-hootl/SKILL.md` SHALL document delegated Sub-Issue provenance, deduplication, rate limits, and `roadmap --flow` observation.

#### Scenario: CLI blocks duplicate or capped sub-issue creation
- **GIVEN** a parent issue that already has a matching sibling Sub-Issue or reached its cap
- **WHEN** `ai-ddd loop sub-issue-check` runs
- **THEN** it exits with code 1 and prints the duplicate or escalation reason
