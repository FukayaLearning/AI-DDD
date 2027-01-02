# Spec Delta

## ADDED Requirements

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
