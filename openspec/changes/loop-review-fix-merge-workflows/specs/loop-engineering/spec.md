## ADDED Requirements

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
