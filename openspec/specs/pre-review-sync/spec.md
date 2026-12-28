# pre-review-sync Specification

## Purpose

Ensure the latest changes from the base branch are merged before review, and mechanically verify regeneration and freshness of the generated roadmap.

## Requirements

### Requirement: CI pre-review gate
The repository MUST run a GitHub Actions workflow on pull requests (`opened`, `synchronize`, `reopened`, `labeled`, `unlabeled`, `edited`) that fetches the base branch and checks `ai-ddd roadmap --check --base <ref>`, `ai-ddd pr-scope` (with `review:exception` and PR body), roadmap regeneration, `npm test -- --require-all`, and `npm run verify:examples`. The workflow MUST fail if behind, stale, failing tests, or multi-change without exception.

#### Scenario: Stale roadmap fails the gate
- **GIVEN** a PR branch modifies `docs/issues/` without regenerating `docs/roadmap.md`
- **WHEN** PR CI runs `ai-ddd roadmap --write` and checks for a diff
- **THEN** the workflow fails and reports that regeneration is required

#### Scenario: Branch behind the base fails the gate
- **GIVEN** a PR branch does not contain the latest commit of the base branch
- **WHEN** PR CI runs `ai-ddd roadmap --check --base origin/<base>`
- **THEN** the workflow fails and reports that the base branch must be merged

#### Scenario: Multiple OpenSpec changes without exception fail the gate
- **GIVEN** a PR branch modifies 2 or more distinct OpenSpec changes without both the `review:exception` label and a documented PR body reason
- **WHEN** PR CI runs `ai-ddd pr-scope --target . --base origin/<base>`
- **THEN** the workflow fails and reports `[Multiple Changes]`

#### Scenario: Multiple OpenSpec changes with review:exception label and PR body reason pass the gate
- **GIVEN** a PR branch modifies 2 or more distinct OpenSpec changes with the `review:exception` label and a non-placeholder rationale under `## Exception Reason`
- **WHEN** PR CI runs `ai-ddd pr-scope --target . --base origin/<base> --allow-multiple --pr-body-file <file>`
- **THEN** the PR scope step succeeds and emits `[Multiple Changes Exception]`

#### Scenario: Up-to-date branch passes the gate
- **GIVEN** a PR branch contains the base branch, stays within one OpenSpec change (or has a valid exception), and the roadmap is up to date
- **WHEN** PR CI runs the checks
- **THEN** the workflow succeeds

### Requirement: Pre-review sync documentation
Project documentation (`AGENTS.md`, `CLAUDE.md`, `README.md`, and `.github/pull_request_template.md`) MUST describe how to merge the base branch, regenerate the roadmap with `ai-ddd roadmap --write`, verify with `ai-ddd roadmap --check --base <ref>` and `ai-ddd pr-scope --target . --base <ref>`, and follow the `1 PR = 1 change` and `review:exception` exception procedure before requesting review.

#### Scenario: Author follows the documented step
- **GIVEN** a developer preparing to request review
- **WHEN** they follow the documented steps
- **THEN** they can merge the base branch, regenerate the roadmap, and run the `--base` roadmap and PR scope checks

#### Scenario: Author documents a multi-change exception
- **GIVEN** a developer whose PR must touch 2 coupled OpenSpec changes
- **WHEN** they follow the documented exception procedure
- **THEN** they record the rationale under `## Exception Reason` in the PR template and apply the `review:exception` label
