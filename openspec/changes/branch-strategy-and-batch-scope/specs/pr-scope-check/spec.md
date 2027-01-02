# Spec Delta

## ADDED Requirements

### Requirement: Auditable batch branch exemption for multiple changes
`ai-ddd pr-scope` MUST exempt a multi-change PR only when its head branch matches `git.batchBranchPatterns` (default `["epic/*", "release/*"]`) AND either `--batch-label` (for `loop:batch` / `batch:hotl`) or valid PR body metadata (`Mode: HOTL|HOOTL` with `Review-Unit:`) is provided. When exempted, it MUST report `[Batch Branch Scope]` listing all changes and emit `[Batch PR Size Summary]` as informational output instead of `[PR Size Warning]`.

#### Scenario: Allowlisted batch branch with explicit marker passes
- **GIVEN** head branch `epic/loop-engineering` touching 2 changes with `Mode: HOTL` and `Review-Unit: epic/loop-engineering` in the PR body (or `--batch-label`)
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the check exits with code 0 and reports `[Batch Branch Scope]` listing both changes

#### Scenario: Allowlisted batch branch without marker or label still fails
- **GIVEN** head branch `epic/loop-engineering` touching 2 changes with neither `--batch-label` nor valid `Mode:`/`Review-Unit:` metadata
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the check fails with exit code 1 and reports `[Multiple Changes]`

#### Scenario: Batch PR exceeding size threshold reports informational summary
- **GIVEN** an exempted batch branch PR with 60 changed files and 2500 changed lines
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** it exits with code 0 and emits `[Batch PR Size Summary]` instead of `[PR Size Warning]`

### Requirement: Multi-archive post-merge follow-up exemption
`ai-ddd pr-scope` MUST allow `chore/close-issue-*` head branches to touch multiple archived OpenSpec changes (`archive/...`) and emit `[Post-Merge Archive Scope]` listing them. If any active non-archive change is modified alongside them, the command MUST still fail with `[Multiple Changes]`.

#### Scenario: Follow-up PR archiving multiple batch changes passes
- **GIVEN** head branch `chore/close-issue-pr-99` modifying only `archive/2027-01-01-alpha` and `archive/2027-01-01-beta`
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the check exits with code 0 and reports `[Post-Merge Archive Scope]`

#### Scenario: Follow-up PR mixing active and archived changes fails
- **GIVEN** head branch `chore/close-issue-pr-99` modifying `archive/2027-01-01-alpha` and active change `gamma`
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the check fails with exit code 1 and reports `[Multiple Changes]`
