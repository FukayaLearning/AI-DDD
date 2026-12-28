# pr-scope-check Specification

## Purpose

Enforce the 1 PR = 1 change policy and surface pull request review-load thresholds mechanically from local git diffs without depending on external APIs.

## Requirements

### Requirement: Single-change scope enforcement
`ai-ddd pr-scope` MUST analyze local `git diff --numstat -z <base>...HEAD` output and identify distinct modified OpenSpec changes under `openspec/changes/<name>/` and `openspec/changes/archive/<entry>/`. When 2 or more distinct changes are modified, the command MUST fail with exit code 1 and report `[Multiple Changes]` unless a valid exception is supplied.

#### Scenario: Single active change passes
- **GIVEN** a branch modifying files under one active OpenSpec change
- **WHEN** `ai-ddd pr-scope --target <dir> --base <ref>` runs
- **THEN** the command exits with code 0 and prints a PASS summary

#### Scenario: Two distinct changes fail without exception
- **GIVEN** a branch modifying two distinct active or archived OpenSpec changes
- **WHEN** `ai-ddd pr-scope --target <dir> --base <ref>` runs
- **THEN** the command fails with exit code 1 and reports `[Multiple Changes]`

### Requirement: Accurate path handling for renames, archives, and non-ASCII names
`ai-ddd pr-scope` MUST handle renamed or moved files and non-ASCII filenames accurately using NUL-delimited local git diff output. Moving files between two different changes or from outside into a change MUST count both endpoints, while archiving a single change (`openspec/changes/<name>/` to `openspec/changes/archive/YYYY-MM-DD-<name>/`) MUST normalize to 1 change.

#### Scenario: Cross-change rename is detected as multiple changes
- **GIVEN** a file moved from `openspec/changes/alpha/` to `openspec/changes/beta/`
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** both `alpha` and `beta` are detected and the command fails with `[Multiple Changes]`

#### Scenario: Single-change archive move counts as one change
- **GIVEN** a branch moving `openspec/changes/foo/` to `openspec/changes/archive/2026-12-28-foo/`
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the check reports 1 change (`archive/2026-12-28-foo`) and succeeds

#### Scenario: Non-ASCII filenames under two changes are detected
- **GIVEN** non-ASCII filenames added under two changes with default git path quoting enabled
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** both changes are detected and the command fails with `[Multiple Changes]`

### Requirement: Multi-change exception via label and PR body reason
Multiple modified changes MUST be allowed only when both `--allow-multiple` (corresponding to the `review:exception` label) and a non-empty, non-placeholder exception reason (via `--exception-reason` or `--pr-body-file` reading `## Exception Reason` / `## 例外理由` or `Exception-Reason:`) are provided. When allowed, the command MUST succeed with a `[Multiple Changes Exception]` warning.

#### Scenario: Label without documented reason still fails
- **GIVEN** a branch modifying 2 changes with `--allow-multiple` and a PR body containing only HTML comments or `N/A` under `## Exception Reason`
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the command fails with exit code 1 and reports `[Multiple Changes]`

#### Scenario: Label with documented PR body reason passes with warning
- **GIVEN** a branch modifying 2 changes with `--allow-multiple` and a non-placeholder rationale under `## Exception Reason`
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the command exits with code 0 and emits `[Multiple Changes Exception]`

### Requirement: Review-load size warning thresholds and validation
`ai-ddd pr-scope` MUST default to `50` changed files and `2000` total added/deleted lines (skipping binary `-` counts), emit `[PR Size Warning]` without failing when either threshold is exceeded, and reject invalid non-integer, negative, empty, or non-numeric `--max-files` / `--max-lines` values with exit code 1.

#### Scenario: Exceeding file or line thresholds emits warnings
- **GIVEN** a single-change diff with `51` changed files and `2100` changed lines
- **WHEN** `ai-ddd pr-scope` runs with default thresholds
- **THEN** the command exits with code 0 and emits `[PR Size Warning]` for both files and lines

#### Scenario: Invalid threshold flag is rejected
- **GIVEN** `--max-files abc` or `--max-lines -1`
- **WHEN** `ai-ddd pr-scope` runs
- **THEN** the command exits with code 1 and reports an invalid threshold message instead of disabling warnings
