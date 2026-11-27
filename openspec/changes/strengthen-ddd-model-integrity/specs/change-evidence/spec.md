# change-evidence Spec Delta

## Purpose
Defines how verification tasks inside an OpenSpec change produce reproducible, auditable evidence and how that evidence is preserved when the change is archived.

## ADDED Requirements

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
