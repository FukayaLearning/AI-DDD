# Proposal
Issue: ISS-0037-HOTFIX

## Why
When PR #35 merged into `master`, `.github/workflows/post-merge-close.yml` successfully archived the change, updated `ISS-0034-FEATURE.md` to `done`, re-stamped `.ja.md`, refreshed `docs/roadmap*.md`, opened PR #36 with `Closes #34`, and merged PR #36. However, GitHub does not trigger built-in `Closes #N` auto-close when a PR is merged using `GITHUB_TOKEN` (`app/github-actions`), leaving Issue #34 `OPEN`.

## What Changes
- Update `.github/workflows/post-merge-close.yml` to explicitly run `gh issue close` for every issue number in `githubIssueNumbers` immediately after the follow-up PR merges into `master`.
- Update `openspec/specs/post-merge-close/spec.md` and `spec.ja.md` to require explicit issue closure after direct bot merges.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `post-merge-close`: Explicitly close linked GitHub Issues via `gh issue close` after the follow-up PR is merged by `github-actions[bot]`.

## Impact
- `.github/workflows/post-merge-close.yml`
- `openspec/specs/post-merge-close/spec.md`, `openspec/specs/post-merge-close/spec.ja.md`
