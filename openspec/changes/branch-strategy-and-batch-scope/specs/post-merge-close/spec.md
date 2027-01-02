# Spec Delta

## ADDED Requirements

### Requirement: Mode-aware post-merge follow-up merge policy
`ai-ddd roadmap --close` MUST detect `Mode: <HITL|HOTL|HOOTL>` from merged PR metadata (defaulting to `HITL`), return `reviewMode` and `followupMergePolicy` (`"human"` for `HITL`/`HOTL`, `"auto"` for `HOOTL`), and `.github/workflows/post-merge-close.yml` MUST auto-merge follow-up PRs only when `followupMergePolicy` is `"auto"`.

#### Scenario: HITL or HOTL merged PR leaves follow-up PR for human merge
- **GIVEN** a merged PR whose metadata indicates `HITL` (default) or `HOTL`
- **WHEN** `ai-ddd roadmap --close --json` runs
- **THEN** `followupMergePolicy` is `"human"` and the workflow does not auto-merge the follow-up PR

#### Scenario: HOOTL merged PR permits automatic follow-up merge
- **GIVEN** a merged PR whose body specifies `Mode: HOOTL`
- **WHEN** `ai-ddd roadmap --close --json` runs
- **THEN** `reviewMode` is `"HOOTL"` and `followupMergePolicy` is `"auto"`
