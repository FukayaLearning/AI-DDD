## MODIFIED Requirements

### Requirement: Status and category value domains
`status` MUST be one of `ready` / `proposed` / `review` / `done` / `hold` / `rejected`. `category` MUST be one of `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL`. `agreed` MUST be an ISO 8601 date (`YYYY-MM-DD`). `change` MUST hold the corresponding change name from `proposed` through `review`. A `done` issue MAY leave `change` empty (for documentation-only issues).

#### Scenario: Done issue without a change is allowed
- **GIVEN** an issue file with `status: done` and empty `change`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command does not report a missing change error

## ADDED Requirements

### Requirement: Issue status integrity against parameters and archive state
`ai-ddd roadmap --check --target <dir>` MUST verify status integrity across issue parameters and OpenSpec change directories:
- Issues with `status: ready` MUST have no unchecked top-level items (`- [ ]` or `* [ ]`) in the `## Parameters` / `## パラメーター` section. Indented unchosen option lines MUST be ignored. Other statuses (such as `hold`) are NOT checked for undecided parameters.
- Issues with `status: proposed` or `status: review` MUST reference an active change under `openspec/changes/<change>` (not an archived change).
- Issues with `status: done` and a non-empty `change` MUST reference an archived change under `openspec/changes/archive/` (not an active change).

#### Scenario: Ready issue with undecided parameter is rejected
- **GIVEN** an issue file with `status: ready` and an unchecked top-level item `* [ ] 1. ...` under `## Parameters`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Undecided Parameters]`

#### Scenario: Proposed issue referencing an archived change is rejected
- **GIVEN** an issue file with `status: proposed` and `change` existing only in `openspec/changes/archive/`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Archived Change]`

#### Scenario: Done issue referencing an active change is rejected
- **GIVEN** an issue file with `status: done` and `change` existing only in `openspec/changes/<change>`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Unarchived Change]`
