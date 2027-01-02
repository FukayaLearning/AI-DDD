# Spec Delta

## ADDED Requirements

### Requirement: Docs verification profile, link checking, and agent-doc parity
`ai-ddd verify` SHALL accept `--profile <ddd|docs>` (overriding `verification.profile` in config). Under the `docs` profile, it MUST run translation checks, glossary checks, roadmap checks, evidence checks, relative link/anchor checks across `README`/`docs`/`openspec/specs`/`examples` (reporting `<file>:<line>`), and `AGENTS.md`/`CLAUDE.md` parity checks (ignoring line 1 translation headers for `.ja.md`).

#### Scenario: Broken relative doc link fails with file and line
- **GIVEN** a Markdown file under `docs/` with a broken relative link on line 5
- **WHEN** `ai-ddd verify --profile docs --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Broken Doc Link]` with the file path and line `5`

#### Scenario: AGENTS.md and CLAUDE.md drift fails verification
- **GIVEN** `AGENTS.md` differs from `CLAUDE.md`
- **WHEN** `ai-ddd verify --profile docs --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports `[Agent Doc Drift]`

### Requirement: Evidence check skips cleanly when no active changes exist
When `--change` is omitted and no active OpenSpec change exists under `openspec/changes/` (excluding `archive/`), `ai-ddd evidence --check` MUST exit with code 0, return `skipped: true` in JSON output, and print a `SKIP:` message logging the skip.

#### Scenario: Zero active changes skips evidence check with log
- **GIVEN** a repository with no active changes under `openspec/changes/`
- **WHEN** `ai-ddd evidence --check --target <dir>` runs
- **THEN** it exits with code 0 and prints a `SKIP:` line stating no active changes were found

### Requirement: Traceability matrix freshness verification
When `docs/traceability/matrix.md` exists in a `ddd-driven` project, `ai-ddd verify` MUST verify that its contents match the freshly rendered traceability matrix and fail with `[Stale Traceability Matrix]` when outdated.

#### Scenario: Stale traceability matrix fails verification
- **GIVEN** a `ddd-driven` project where `docs/traceability/matrix.md` differs from the rendered matrix
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** it fails with exit code 1 and reports `[Stale Traceability Matrix]`
