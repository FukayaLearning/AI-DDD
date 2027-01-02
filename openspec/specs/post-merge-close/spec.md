# post-merge-close Specification

## Purpose

Deterministically archive merged OpenSpec changes, mark linked pre-issues `done`, re-stamp derived translation siblings, regenerate the roadmap, and open a follow-up PR with `Closes #N` when a pull request merges into `master` without depending on an AI agent.

## Requirements

### Requirement: Deterministic post-merge target identification
`ai-ddd roadmap --close` MUST identify linked `ISS-<NNNN>-<TYPE>` / `ISS2-<NNNN>-<TYPE>` issues and active OpenSpec changes from the merged PR's changed file list first (`openspec/changes/<change>/`, excluding `archive/`, and its `proposal.md` `Issue:` line). Only when zero issue IDs are matched from changed `proposal.md` files, it MUST fall back to explicit `ISS-` / `ISS2-` IDs or GitHub closing keywords (`Closes #N`, `Fixes #N`, `Resolves #N`) in the PR title and body. When multiple issues or changes match, all matched items MUST be processed sequentially. When zero items match, the command MUST exit with code 0 and report `skipped: true`.

#### Scenario: Change diff proposal identifies the target issue and change
- **GIVEN** a merged PR modifies `openspec/changes/my-change/proposal.md` containing `Issue: ISS-0034-FEATURE`
- **WHEN** `ai-ddd roadmap --close` runs
- **THEN** it selects `my-change` and `ISS-0034-FEATURE` without relying on PR body text

#### Scenario: PR without change diff falls back to PR title and body
- **GIVEN** a merged PR has no files under `openspec/changes/` and its body contains `Closes #34`
- **WHEN** `ai-ddd roadmap --close` runs
- **THEN** it resolves GitHub Issue #34 to `ISS-0034-FEATURE` in `docs/issues/`

#### Scenario: Multiple matched issues and changes are all processed
- **GIVEN** a merged PR modifies two active changes linked to two distinct issues
- **WHEN** `ai-ddd roadmap --close` runs
- **THEN** both changes are archived and both issues are marked `done` sequentially

#### Scenario: Unlinked PR skips cleanly
- **GIVEN** a merged PR touches no active change and mentions no issue ID or closing keyword
- **WHEN** `ai-ddd roadmap --close` runs
- **THEN** it makes no file mutations, reports `skipped: true`, and exits with code 0

### Requirement: Post-merge archiving, issue closure, translation re-stamping, and roadmap regeneration
For each matched target, `ai-ddd roadmap --close` MUST move the active change directory to `openspec/changes/archive/<YYYY-MM-DD>-<change>/` without modifying `openspec/specs/`, update the base issue file's front-matter `status:` to `done` (leaving already `done` or `rejected` issues untouched), re-stamp any existing derived locale siblings (such as `.ja.md`) with the updated base SHA-256 hash, and regenerate `docs/roadmap.md` and `docs/roadmap.ja.md`. When `--dry-run` is passed, it MUST report planned actions without mutating files.

#### Scenario: Active change is archived and issue is marked done
- **GIVEN** active change `my-change` and issue `docs/issues/ISS-0034-FEATURE.md` (`status: review`) with stamped sibling `ISS-0034-FEATURE.ja.md`
- **WHEN** `ai-ddd roadmap --close --date 2026-12-20` runs
- **THEN** `openspec/changes/my-change` moves to `openspec/changes/archive/2026-12-20-my-change`, `status` becomes `done`, `ISS-0034-FEATURE.ja.md` is re-stamped, and `docs/roadmap.md` / `docs/roadmap.ja.md` omit the closed issue

#### Scenario: Existing archive destination fails without overwriting or partial mutations
- **GIVEN** two matched active changes where the first destination is free and the second destination (`openspec/changes/archive/2026-12-20-<change>`) already exists
- **WHEN** `ai-ddd roadmap --close --date 2026-12-20` runs
- **THEN** the command fails with exit code 1 before moving any change, updating any issue, re-stamping any translation, or regenerating the roadmap

#### Scenario: Dry run makes no mutations
- **GIVEN** a valid matched change and issue
- **WHEN** `ai-ddd roadmap --close --dry-run --json` runs
- **THEN** it prints the planned actions and leaves all files unchanged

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

### Requirement: Mode-aware post-merge follow-up merge policy
`ai-ddd roadmap --close` MUST detect `Mode: <HITL|HOTL|HOOTL>` from merged PR metadata (defaulting to `HITL`), return `reviewMode` and `followupMergePolicy` (`"human"` for `HITL`/`HOTL`, `"auto"` for `HOOTL`), and `.github/workflows/post-merge-close.yml` MUST auto-merge follow-up PRs only when `followupMergePolicy` is `"auto"`.

#### Scenario: HITL or HOTL merged PR leaves follow-up PR for human merge
- **GIVEN** a merged PR whose metadata indicates `HITL` (default) or `HOTL`
- **WHEN** `ai-ddd roadmap --close --json` runs
- **THEN** `followupMergePolicy` is `"human"` and the workflow does not auto-merge the follow-up PR

#### Scenario: HOOTL merged PR permits automatic follow-up merge
- **GIVEN** a merged PR whose body specifies `Mode: HOOTL`
- **WHEN** `ai-ddd roadmap --close --json` runs
- **THEN** `reviewMode` is `"HOOTL"` and `followupMergePolicy` is `"auto"`
