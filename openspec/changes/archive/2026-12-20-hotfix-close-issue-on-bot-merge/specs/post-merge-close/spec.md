# Spec Delta

## MODIFIED Requirements

### Requirement: Post-merge GitHub Actions follow-up PR pipeline
The repository MUST provide `.github/workflows/post-merge-close.yml` triggered on `pull_request` (`types: [closed]`, `branches: [master]`) when `merged == true`, skipping follow-up PR branches (`chore/close-issue-*`). When `ai-ddd roadmap --close` produces changes, the workflow MUST verify with `roadmap --check` and `verify`, commit to `chore/close-issue-pr-<PR_NUMBER>`, open a PR targeting `master` with `Closes #<N>` for every closed GitHub Issue number, and enable auto-merge when `allow_auto_merge` is `true` (or merge directly when `master` is unprotected). When the follow-up PR state is confirmed `MERGED`, the workflow MUST explicitly run `gh issue close` for every number in `githubIssueNumbers` because merges performed by `GITHUB_TOKEN` do not trigger GitHub's built-in `Closes #N` auto-close.

#### Scenario: Post-merge workflow opens verified follow-up PR
- **GIVEN** a PR linked to `ISS-0034-FEATURE` is merged into `master`
- **WHEN** `.github/workflows/post-merge-close.yml` runs
- **THEN** it executes `ai-ddd roadmap --close`, verifies repository checks, pushes `chore/close-issue-pr-<N>`, and opens a follow-up PR containing `Closes #34`

#### Scenario: Bot-merged follow-up PR explicitly closes linked GitHub Issues
- **GIVEN** the follow-up PR for a merged PR is confirmed `MERGED` by `github-actions[bot]`
- **WHEN** `.github/workflows/post-merge-close.yml` completes the merge step
- **THEN** it explicitly invokes `gh issue close` for every issue number in `githubIssueNumbers`

#### Scenario: Deferred merge of follow-up PR closes remaining open GitHub Issues
- **GIVEN** a `chore/close-issue-*` follow-up PR was left `OPEN` (e.g., via `--auto` or branch protection) and is later merged into `master`
- **WHEN** the `pull_request` `closed` event fires for that follow-up PR
- **THEN** the `close-issues-after-followup-merge` job reads `Closes #<N>` lines from the follow-up PR body and closes any referenced issue still `OPEN` without creating another follow-up PR
