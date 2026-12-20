# pre-review-sync Specification

## Purpose

Ensure the latest changes from the base branch are merged before review, and mechanically verify regeneration and freshness of the generated roadmap.

## Requirements

### Requirement: CI pre-review gate
The repository MUST have a GitHub Actions workflow that, on pull requests, fetches the base branch and runs `ai-ddd roadmap --check --base <ref>`, roadmap regeneration and diff check, `npm test`, and `npm run verify:examples`. If the branch is behind, generated artifacts are stale, or tests fail, the workflow MUST fail.

#### Scenario: Stale roadmap fails the gate
- **GIVEN** a PR branch modifies `docs/issues/` without regenerating `docs/roadmap.md`
- **WHEN** PR CI runs `ai-ddd roadmap --write` and checks for a diff
- **THEN** the workflow fails and reports that regeneration is required

#### Scenario: Branch behind the base fails the gate
- **GIVEN** a PR branch does not contain the latest commit of the base branch
- **WHEN** PR CI runs `ai-ddd roadmap --check --base origin/<base>`
- **THEN** the workflow fails and reports that the base branch must be merged

#### Scenario: Up-to-date branch passes the gate
- **GIVEN** a PR branch contains the base branch and the roadmap is up to date
- **WHEN** PR CI runs the checks
- **THEN** the workflow succeeds

### Requirement: Pre-review sync documentation
Project documentation (`AGENTS.md`, `CLAUDE.md`, `README.md`) MUST describe how to merge the base branch, regenerate the roadmap with `ai-ddd roadmap --write`, and verify with `ai-ddd roadmap --check --base <ref>` before requesting review.

#### Scenario: Author follows the documented step
- **GIVEN** a developer preparing to request review
- **WHEN** they follow the documented steps
- **THEN** they can merge the base branch, regenerate the roadmap, and run the `--base` check
