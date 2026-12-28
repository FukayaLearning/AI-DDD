# pre-review-sync Specification

## Purpose

Ensure the latest changes from the base branch are merged before review, and mechanically verify regeneration and freshness of the generated roadmap.

## Requirements

### Requirement: CI pre-review gate
The repository MUST have a GitHub Actions workflow that, on pull requests, fetches the base branch and runs `ai-ddd roadmap --check --base <ref>`, `ai-ddd glossary --check --target .`, `ai-ddd verify --target .`, roadmap regeneration and diff check, `npm test -- --require-all`, and `npm run verify:examples`. If the branch is behind, generated artifacts are stale, a required toolchain is missing, or tests fail, the workflow MUST fail.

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

#### Scenario: Missing required toolchain fails CI tests
- **GIVEN** a CI run lacks a required verification toolchain (such as Go or Playwright Chromium)
- **WHEN** PR CI runs `npm test -- --require-all`
- **THEN** the test runner fails with exit code 1 and reports the missing required toolchain

### Requirement: Pre-review sync documentation
Project documentation (`AGENTS.md`, `CLAUDE.md`, `README.md`) MUST describe how to merge the base branch, regenerate the roadmap with `ai-ddd roadmap --write`, verify with `ai-ddd roadmap --check --base <ref>`, inspect local toolchains with `ai-ddd doctor`, and run CI-equivalent local tests with `npm test -- --require-all` before requesting review.

#### Scenario: Author follows the documented step
- **GIVEN** a developer preparing to request review
- **WHEN** they follow the documented steps
- **THEN** they can merge the base branch, regenerate the roadmap, and run the `--base` check

#### Scenario: Author verifies local toolchains before CI
- **GIVEN** a developer preparing local verification before opening a PR
- **WHEN** they follow the documented toolchain verification instructions
- **THEN** they can run `ai-ddd doctor` and `npm test -- --require-all` to match CI coverage

### Requirement: Generated artifact diff noise reduction in pull requests
The repository MUST mark deterministic generated artifacts (`docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, `examples/*/docs/traceability/matrix.md`) as `linguist-generated=true` in root `.gitattributes` and keep hand-translated files uncollapsed (except generated `docs/roadmap.ja.md`). Generated files MUST retain "do not edit" headers, and `.github/pull_request_template.md` MUST explain collapsed diffs and review commands.

#### Scenario: Deterministic generated artifacts are marked linguist-generated
- **GIVEN** the repository-root `.gitattributes`
- **WHEN** `git check-attr linguist-generated` is queried for `docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, and `examples/typescript/docs/traceability/matrix.md`
- **THEN** each path reports `linguist-generated: set` (true)

#### Scenario: Hand-translated files remain visible in PR diffs
- **GIVEN** the repository-root `.gitattributes`
- **WHEN** `git check-attr linguist-generated` is queried for `README.ja.md`, `docs/issues/ISS-0023-CHORE.ja.md`, or `openspec/specs/pre-review-sync/spec.ja.md`
- **THEN** each path reports `linguist-generated: unspecified` so GitHub PR diffs stay expanded for human review

#### Scenario: Pull request template guides reviewers on collapsed generated diffs
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** a contributor opens a pull request
- **THEN** the template notes that generated files are collapsed via `.gitattributes`, states that translation files remain visible for human review, and lists the verification commands
