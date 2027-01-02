# change-evidence Specification

## Purpose
Defines how verification tasks inside an OpenSpec change produce reproducible, auditable evidence and how that evidence is preserved when the change is archived.

## Requirements

### Requirement: Verification tasks carry evidence files
A task marked `[verify]` in `tasks.md` SHALL have `openspec/changes/<change>/evidence/<task-id>/` containing `README.md` and either (`check.sh` and `result.txt`) or `review.md`.

#### Scenario: Executable verification has script and result
- **GIVEN** a completed `[verify]` task whose acceptance is an executable command
- **WHEN** the evidence directory is inspected
- **THEN** it contains `README.md`, `check.sh`, and `result.txt`

#### Scenario: Context verification has review
- **GIVEN** a completed `[verify]` task whose acceptance requires semantic review
- **WHEN** the evidence directory is inspected
- **THEN** it contains `README.md` and `review.md`

### Requirement: Evidence README records task provenance
`README.md` SHALL record the task ID, the task commit, checked files, executed command, exit code, result summary, and pass/fail judgment using the labels `Task:`, `Commit:`, `Files:`, and `Result:`.

#### Scenario: README identifies task commit and files
- **GIVEN** a `[verify]` task marked `[x]` in `tasks.md`
- **WHEN** `README.md` is inspected
- **THEN** it names the task commit, the checked files, and the pass/fail result under the required labels

### Requirement: Executable evidence is reproducible
`check.sh` SHALL be a POSIX shell script that runs from the repository root, uses repository-relative paths, is deterministic, and exits non-zero on failure. `result.txt` SHALL capture stdout/stderr and a final `EXIT_CODE=<n>` line.

#### Scenario: Rerunning check.sh reproduces the result
- **GIVEN** an evidence directory with `check.sh` and `result.txt`
- **WHEN** `check.sh` is executed from the repository root
- **THEN** it performs the same checks and produces the same pass/fail outcome recorded in `result.txt`

### Requirement: Context evidence records viewpoints per file
For semantic checks, `review.md` SHALL list each viewpoint, checked files, expected result, observed result, pass/fail judgment, and any reproducible `grep`/regular-expression command used.

#### Scenario: Review lists per-file observations
- **GIVEN** a context verification covering multiple files
- **WHEN** `review.md` is inspected
- **THEN** each viewpoint has a row per checked file with expected, observed, and pass/fail values

### Requirement: Evidence survives archiving unchanged
`openspec archive` SHALL move the change's `evidence/` directory into the archive together with the other change artifacts, without rewriting, translating, or deleting it.

#### Scenario: Archived change retains evidence
- **GIVEN** a change with `evidence/` that is archived
- **WHEN** the archive directory is inspected
- **THEN** `evidence/` is present with the same task directories and files, and no evidence file was translated or removed

### Requirement: Evidence index summarizes all verification tasks
Each change SHALL provide `evidence/index.md` listing every `[verify]` task with its task commit, checked files, evidence path, and result, so reviewers can audit the change without opening every task directory.

#### Scenario: Index covers every verification task
- **GIVEN** a change with multiple `[verify]` tasks
- **WHEN** `evidence/index.md` is inspected
- **THEN** every `[verify]` task ID appears exactly once with its commit, files, evidence path, and pass/fail result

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
