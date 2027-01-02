# pre-review-sync Specification

## Purpose

Ensure the latest changes from the base branch are merged before review, and mechanically verify regeneration and freshness of the generated roadmap.

## Requirements

### Requirement: CI pre-review gate
The repository MUST run a GitHub Actions workflow on pull requests (`opened`, `synchronize`, `reopened`, `labeled`, `unlabeled`, `edited`) that fetches the base branch and runs `ai-ddd roadmap --check --base <ref>`, `ai-ddd pr-scope` (`review:exception` + PR body), `ai-ddd glossary --check`, `ai-ddd verify`, roadmap regeneration, `npm test -- --require-all`, and `npm run verify:examples`. It MUST fail on sync, scope, staleness, toolchain, or test failures.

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

#### Scenario: Missing required toolchain fails CI tests
- **GIVEN** a CI run lacks a required verification toolchain (such as Go or Playwright Chromium)
- **WHEN** PR CI runs `npm test -- --require-all`
- **THEN** the test runner fails with exit code 1 and reports the missing required toolchain

### Requirement: Pre-review sync documentation
Project documentation (`AGENTS.md`, `CLAUDE.md`, `README.md`, and `.github/pull_request_template.md`) MUST describe how to merge the base branch, regenerate the roadmap (`ai-ddd roadmap --write`), verify with `roadmap --check --base <ref>` and `pr-scope --target . --base <ref>`, follow `1 PR = 1 change` and `review:exception`, inspect toolchains (`ai-ddd doctor`), and run `npm test -- --require-all` before review.

#### Scenario: Author follows the documented step
- **GIVEN** a developer preparing to request review
- **WHEN** they follow the documented steps
- **THEN** they can merge the base branch, regenerate the roadmap, and run the `--base` roadmap and PR scope checks

#### Scenario: Author documents a multi-change exception
- **GIVEN** a developer whose PR must touch 2 coupled OpenSpec changes
- **WHEN** they follow the documented exception procedure
- **THEN** they record the rationale under `## Exception Reason` in the PR template and apply the `review:exception` label

#### Scenario: Author verifies local toolchains before CI
- **GIVEN** a developer preparing local verification before opening a PR
- **WHEN** they follow the documented toolchain verification instructions
- **THEN** they can run `ai-ddd doctor` and `npm test -- --require-all` to match CI coverage

### Requirement: Generated artifact diff noise reduction in pull requests
The repository MUST mark deterministic generated artifacts (`docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, `examples/*/docs/traceability/matrix.md`) as `linguist-generated=true` in root `.gitattributes` and keep hand-translated files uncollapsed (except generated `docs/roadmap.ja.md`). Generated files MUST retain "do not edit" headers, and `.github/pull_request_template.md` MUST explain collapsed diffs and review commands.

#### Scenario: Deterministic generated artifacts are marked linguist-generated
- **GIVEN** the repository-root `.gitattributes`
- **WHEN** `git check-attr linguist-generated` is queried for `docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, and `examples/typescript/docs/traceability/matrix.md`
- **THEN** each path reports `linguist-generated: true`

#### Scenario: Hand-translated files remain visible in PR diffs
- **GIVEN** the repository-root `.gitattributes`
- **WHEN** `git check-attr linguist-generated` is queried for `README.ja.md`, `docs/issues/ISS-0023-CHORE.ja.md`, or `openspec/specs/pre-review-sync/spec.ja.md`
- **THEN** each path reports `linguist-generated: unspecified` so GitHub PR diffs stay expanded for human review

#### Scenario: Pull request template guides reviewers on collapsed generated diffs
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** a contributor opens a pull request
- **THEN** the template notes that generated files are collapsed via `.gitattributes`, states that translation files remain visible for human review, and lists the verification commands

### Requirement: Merge commit policy and solo branch protection documentation
The repository MUST provide `docs/git-policy.md` (with stamped `docs/git-policy.ja.md`) defining the base branch, merge-commit recommendation (`COMMIT_MESSAGES`; squash drops the merge executor from `author`), subject format (`<summary> (ISS-<NNNN>-<TYPE>, Change: <change>)`), and solo/team branch protection (`pre-review-sync` required check, no force-push/deletion). `AGENTS.md`, `CLAUDE.md`, and `.github/pull_request_template.md` MUST reference this policy.

#### Scenario: Git policy documents merge traceability and solo protection
- **GIVEN** `docs/git-policy.md` and `docs/git-policy.ja.md` in the repository
- **WHEN** the documents are inspected and `ai-ddd verify --target .` runs
- **THEN** both document merge-commit actor traceability, `COMMIT_MESSAGES`, the `ISS-...` + `Change:` subject format, and the solo `gh api` branch-protection recipe, and translation checks pass

#### Scenario: Pull request template surfaces base branch and merge subject guidance
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** a contributor opens a pull request
- **THEN** the template includes a base branch reference and merge commit subject reminder matching `ISS-<NNNN>-<TYPE>` and `Change: <change>`

### Requirement: Artifact completeness checks in pre-review CI workflow
`.github/workflows/pr-check.yml` MUST run `ai-ddd verify --profile docs --target .`, `ai-ddd evidence --check --target .`, `openspec validate --strict` for each active change (logging a skip when none exist), `openspec validate --specs`, `diff -u AGENTS.md CLAUDE.md`, and traceability matrix freshness verification across the reference examples.

#### Scenario: Pre-review CI workflow executes completeness checks
- **GIVEN** `.github/workflows/pr-check.yml`
- **WHEN** the workflow definition is inspected
- **THEN** it includes steps for `verify --profile docs`, `evidence --check`, active-change `openspec validate --strict`, `openspec validate --specs`, `diff -u AGENTS.md CLAUDE.md`, and example traceability freshness

### Requirement: PR template references review guide and human checklist
`.github/pull_request_template.md` MUST include placeholders for `Issue`, `Change`, `Base Branch`, `Mode`, and `Review-Unit`, links/references to `docs/reviews/<change>/guide.md` and `evidence/index.md`, recommended reading order, and a concise human-focused review checklist keeping mechanical checks delegated to CI.

#### Scenario: PR template carries review guide and metadata fields
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** inspecting the template
- **THEN** it includes `Issue`, `Change`, `Base Branch`, `Mode`, `Review-Unit`, `guide.md`, `evidence/index.md`, reading order, and human-focused checklist items
