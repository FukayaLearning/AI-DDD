## ADDED Requirements

### Requirement: Evidence freshness verification with exclusions and Allow-Modified
Inside a Git repository, `verifyEvidence` SHALL verify that each evidence `README.md` `Commit:` SHA is an ancestor of `HEAD` and that no path listed in `Files:` was modified since that commit unless excluded by `isExcludedFromStaleness` (evidence files, archive, translations/`i18n/`, `docs/roadmap*.md`, `tasks.md`, `docs/loops/**`, `docs/issues/*.md`) or listed under `Allow-Modified:`. Non-Git directories MUST skip Git freshness checks cleanly.

#### Scenario: Modified target file fails while excluded or allowed changes pass
- **GIVEN** a completed `[verify]` task in a Git repository referencing a commit and `Files:`
- **WHEN** a target code file is modified afterward without `Allow-Modified:`, versus when only a translation/evidence file or an `Allow-Modified:` file changes
- **THEN** the first fails naming task ID, file, and expected/actual commit, while the second passes

### Requirement: Active-change evidence index generation and validation
`generateEvidenceIndex` SHALL emit `evidence/index.md` with columns `Task | Commit | Files | Evidence path | Result` linking each `./<task-id>/README.md`. `verifyEvidence` MUST require `evidence/index.md` covering every completed `[verify]` task on active changes while continuing to ignore/grandfather archived changes under `openspec/changes/archive/`.

#### Scenario: Missing index fails on active change and passes after generation
- **GIVEN** an active change with a completed `[verify]` task and no `evidence/index.md`
- **WHEN** `verifyEvidence` runs before and after `generateEvidenceIndex`
- **THEN** it fails before generation and passes once `evidence/index.md` covers the task

### Requirement: Opt-in evidence reproducibility execution
When `reproduce: true` is passed to `verifyEvidence`, it SHALL compare each `check.sh` exit code executed from the repository root against `EXIT_CODE=<n>` in `result.txt`, failing with task ID, script path, expected, and actual values on mismatch. Missing optional toolchains MUST be skipped with a logged reason rather than failing.

#### Scenario: Reproduce detects exit code mismatch and confirms matching script
- **GIVEN** an executable `check.sh` and `result.txt` recording `EXIT_CODE=0`
- **WHEN** `verifyEvidence` runs with `reproduce: true` for a matching script and a failing script
- **THEN** the matching script passes and the failing script fails reporting expected `0` and actual non-zero exit code
