# Spec Delta

## ADDED Requirements

### Requirement: GitFlow branch strategy, incremental sync, and HOOTL merge authority
The platform MUST configure and document GitFlow-style branch progression (`feature/*` -> `develop` -> `release/*` -> `<baseBranch>`), designating `release` as the final `HOTL` human review unit and `epic/*` as internal integration. `loop-hotl` MUST run `openspec sync` per feature before merging into EPIC/release. HOOTL base-branch merges MUST follow the configured `git.hootlMergePolicy` with strict automated checks and audit logging.

#### Scenario: Git policy and loop skills describe GitFlow release review unit
- **GIVEN** `docs/git-policy.md`, `skills/loop-hotl/SKILL.md`, and `skills/loop-hootl/SKILL.md`
- **WHEN** the documents are inspected
- **THEN** they designate `develop` as the source for `release` branches, `release` as the final human review unit, per-feature `openspec sync` timing, and `git.hootlMergePolicy` as the single source of truth for HOOTL merge authority
