## MODIFIED Requirements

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

### Requirement: Roadmap is generated from issue files
`docs/roadmap.md` (English base) and `docs/roadmap.ja.md` MUST be generated from `docs/issues/`. Columns MUST be `ID`, `Category`, `Title`, `Agreed`, `Change`, and `Status`. `done` and `rejected` issues MUST NOT appear in the roadmap. The roadmap is a generated artifact and MUST NOT be edited by hand.

#### Scenario: Roadmap lists active issues only
- **GIVEN** `docs/issues/` contains `ready`, `proposed`, and `done` issues
- **WHEN** `ai-ddd roadmap --write --target <dir>` runs
- **THEN** `docs/roadmap.md` lists only `ready` and `proposed` rows and omits `done` rows
