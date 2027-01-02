# issue-roadmap Specification

## Purpose

Record agreed issues one file per issue in the repository so issue IDs, statuses, and corresponding changes are machine-verifiable, and generate a roadmap so humans can track priorities and progress.

## Requirements

### Requirement: Issue identifier format
Issue IDs MUST use the `ISS-<NNNN>-<TYPE>` format. `NNNN` MUST be the zero-padded 4-digit GitHub Issue number, and `TYPE` MUST be one of `CHORE` / `FEATURE` / `HOTFIX`. `TYPE` is assigned at Issue creation and MUST NOT be changed thereafter. Issue numbers exceeding 9999 MUST move to the `ISS2-<NNNN>-<TYPE>` namespace. Priority (Rank) MUST NOT be included in the ID.

#### Scenario: Issue number becomes a zero-padded identifier
- **GIVEN** GitHub Issue #10 is created and classified as `FEATURE`
- **WHEN** the issue is imported into the repository
- **THEN** the issue ID becomes `ISS-0010-FEATURE`

#### Scenario: Type is frozen after creation
- **GIVEN** an issue created as `ISS-0010-FEATURE`
- **WHEN** the nature of the work changes to `HOTFIX`
- **THEN** the ID is not changed; changing the type is handled by opening a new issue

#### Scenario: Number overflow moves to the ISS2 namespace
- **GIVEN** an issue with Issue number 10000
- **WHEN** the issue ID is assigned
- **THEN** the ID becomes `ISS2-10000-<TYPE>`, avoiding collision with existing `ISS-` IDs

### Requirement: Per-issue files are the source of truth
Agreed issues MUST be recorded as one file per issue at `docs/issues/ISS-<NNNN>-<TYPE>.md`. The directory MUST be flat, and paths MUST NOT be moved when status changes. Each base file MUST carry YAML front-matter with `id`, `status`, `category`, `agreed`, `change`, and `source` (and MUST NOT carry `rank`). When derived locale siblings (e.g., `docs/issues/ISS-<NNNN>-<TYPE>.ja.md`) exist, they MUST NOT duplicate YAML front-matter and MUST carry an `ai-ddd-translation` header on line 1 referencing the base issue file.

#### Scenario: Agreed issue is recorded as one file
- **GIVEN** a human explicitly instructs starting `ISS-0010-FEATURE`
- **WHEN** the issue is recorded in the repository
- **THEN** `docs/issues/ISS-0010-FEATURE.md` is added with English prose and front-matter recording ID, status, category, agreed date, and source Issue

#### Scenario: Status change edits only that issue's file
- **GIVEN** `docs/issues/ISS-0010-FEATURE.md` has `status: ready`
- **WHEN** a change is proposed and status advances to `proposed`
- **THEN** only that file's `status` (and `change`) lines are updated (and its `.ja.md` sibling is re-stamped if present); no other issue files or paths move

#### Scenario: Derived issue sibling is ignored by roadmap loader
- **GIVEN** `docs/issues/` contains both `ISS-0011-CHORE.md` (with front-matter) and `ISS-0011-CHORE.ja.md` (with `ai-ddd-translation` header and no front-matter)
- **WHEN** `ai-ddd roadmap --check --target .` runs
- **THEN** `loadIssueFiles` skips `ISS-0011-CHORE.ja.md` and validates only the base `ISS-0011-CHORE.md` record

### Requirement: Status and category value domains
`status` MUST be one of `ready` / `proposed` / `review` / `done` / `hold` / `rejected`. `category` MUST be one of `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL`. `agreed` MUST be an ISO 8601 date (`YYYY-MM-DD`). `change` MUST hold the corresponding change name from `proposed` through `review`. A `done` issue MAY leave `change` empty (for documentation-only issues).

#### Scenario: Invalid status is rejected
- **GIVEN** front-matter `status` is `doing`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the file and invalid value

#### Scenario: Proposed issue without a change is rejected
- **GIVEN** an issue file with `status: proposed` and empty `change`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the missing change

#### Scenario: Done issue without a change is allowed
- **GIVEN** an issue file with `status: done` and empty `change`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command does not report a missing change error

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

### Requirement: Roadmap is generated from issue files
`docs/roadmap.md` (English base) and `docs/roadmap.ja.md` MUST be generated from `docs/issues/`. Columns MUST be `ID`, `Category`, `Title`, `Agreed`, `Change`, and `Status`. `done` and `rejected` issues MUST NOT appear in the roadmap. The roadmap is a generated artifact and MUST NOT be edited by hand.

#### Scenario: Roadmap lists active issues only
- **GIVEN** `docs/issues/` contains `ready`, `proposed`, and `done` issues
- **WHEN** `ai-ddd roadmap --write --target <dir>` runs
- **THEN** `docs/roadmap.md` lists only `ready` and `proposed` rows and omits `done` rows

#### Scenario: Generated roadmap is refreshed after regeneration
- **GIVEN** two branches add different issue files and `docs/roadmap.md` conflicts
- **WHEN** `ai-ddd roadmap --write --target <dir>` runs after merging
- **THEN** `docs/roadmap.md` is regenerated from current `docs/issues/` contents and stays consistent without manual merging

### Requirement: Roadmap consistency check
`ai-ddd roadmap --check --target <dir>` MUST check ID format (`ISS-` / `ISS2-`), filename-to-`id` match, ID uniqueness, `status` / `category` value domains, `agreed` date format, `change` existence from `proposed` onward, existence of `ISS` declared in `proposal.md`, collisions with existing `REQ-` / `SCN-` / `UT-` / `IT-`, and freshness of `docs/roadmap.md`. It MUST fail with exit code 1 on any violation. Projects without `docs/issues/` MUST be skipped.

#### Scenario: Orphan proposal reference is rejected
- **GIVEN** `proposal.md` declares `Issue: ISS-0010-FEATURE` but `docs/issues/ISS-0010-FEATURE.md` does not exist
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the orphan ISS reference

#### Scenario: Projects without a roadmap are skipped
- **GIVEN** a generated project without `docs/issues/`
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command exits with code 0 and performs no roadmap checks

### Requirement: Proposal declares its source issue
`proposal.md` in roadmap-managed projects MUST place a single line `Issue: ISS-<NNNN>-<TYPE>` immediately after `# Proposal`. One issue MUST map to one requirement and one change; one requirement MAY have multiple `REQ-` IDs. When two independent requirements emerge, the issue MUST be split.

#### Scenario: Proposal carries the issue line
- **GIVEN** a change corresponding to `ISS-0010-FEATURE`
- **WHEN** `proposal.md` is created
- **THEN** a single line `Issue: ISS-0010-FEATURE` appears immediately after `# Proposal`

#### Scenario: Two independent requirements split the issue
- **GIVEN** two independent requirements (performance and auditability) emerge from one issue
- **WHEN** changes are proposed
- **THEN** the issue is split into two, each mapping to one requirement and one change

### Requirement: Migration of existing issue identifiers
Existing issue IDs (`ISS-<TYPE>-<NNN>` format) MUST be migrated to the new format. Old IDs MUST be discarded without retaining a mapping table. Existing Issue titles MUST be updated to the new IDs.

#### Scenario: Existing issue titles are rewritten
- **GIVEN** Issue #10 titled `ISS-QUAL-003: ...`
- **WHEN** migration runs
- **THEN** the title is updated to `ISS-0010-FEATURE: ...`, and the old ID no longer remains in the repository or Issue title

### Requirement: AI Sub-Issue provenance and delegated agreement semantics
`src/roadmap.js` SHALL parse optional `origin` (`human` | `ai-sub-issue`, default `human`), `parent`, and `delegated_at` fields. When `origin` is `ai-sub-issue`, `agreed` MUST be empty (else `[Misrepresented Human Agreement]`), `delegated_at` MUST be `YYYY-MM-DD`, `parent` MUST trace without cycles to a human-agreed ancestor, and `[Undecided Parameters]` MUST remain enforced on `status: ready`. The roadmap `Agreed` column SHALL render `delegated:<date>`.

#### Scenario: Misrepresented agreement and valid delegated Sub-Issue
- **GIVEN** an `ai-sub-issue` file with `agreed: 2027-01-02` versus one with empty `agreed`, valid `delegated_at`, and a human parent
- **WHEN** `checkRoadmap` and `renderRoadmap` run
- **THEN** the first fails with `[Misrepresented Human Agreement]`, while the second passes and renders `delegated:<date>` in the `Agreed` column

### Requirement: Sub-Issue deduplication, rate caps, and flow reporting
`checkSubIssueCreation` SHALL verify parent existence, reject exact or near-duplicate sibling titles (Jaccard >= 0.75), and enforce per-parent and per-loop caps with `escalate: true` when reached. `buildIssueFlowReport` and `ai-ddd roadmap --flow` SHALL summarize human vs AI Sub-Issue counts by status, parent groups, exceptions, and links.

#### Scenario: Duplicate and cap checks escalate cleanly
- **GIVEN** a human parent with existing AI Sub-Issues
- **WHEN** `checkSubIssueCreation` checks a near-duplicate title or exceeds `maxPerParent` / `maxPerLoop`
- **THEN** it returns `allowed: false` with the duplicate reference or `escalate: true`
