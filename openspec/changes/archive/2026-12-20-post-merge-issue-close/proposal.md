# Proposal
Issue: ISS-0034-FEATURE

## Why
Currently, after merging a pull request into `master`, archiving the OpenSpec change, marking the pre-issue `status: done`, re-stamping derived `.ja.md` siblings, regenerating `docs/roadmap*.md`, and closing the GitHub Issue are performed manually or by an AI agent in a follow-up commit. Moving spec sync before PR creation and automating closure/archiving via a deterministic CI pipeline removes AI dependency, prevents stale statuses/roadmaps, and allows PR review feedback to be addressed via `openspec update change` before merge.

## What Changes
- Add a deterministic post-merge closure module (`src/post-merge.js`) and expose it via `ai-ddd roadmap --close` (`src/cli.js`), exporting `findProposalIssueLine` from `src/roadmap.js` for reuse.
- Add `.github/workflows/post-merge-close.yml` triggered on `pull_request` (`types: [closed]`, `branches: [master]`) when `merged == true`, with a loop guard for `chore/close-issue-*` branches.
- Open an automated follow-up PR (`chore/close-issue-pr-<N>`) with `Closes #<issue>` lines in its body, using `--auto` when `allow_auto_merge` is enabled or merging directly when `master` is unprotected.
- Add unit tests in `tests/post-merge.test.mjs` and register them in `tests/run-all.mjs`.
- Update `docs/issue-rules.md` to document the `openspec sync` before PR and post-merge archive/closure workflow.

## Capabilities

### New Capabilities
- `post-merge-close`: Deterministic identification, archiving, pre-issue closure, translation re-stamping, roadmap regeneration, and follow-up PR creation after a PR merges into `master`.

### Modified Capabilities
None.

## Impact
- `src/roadmap.js`: export `findProposalIssueLine`
- `src/post-merge.js`: new deterministic post-merge closure logic
- `src/cli.js`: add `ai-ddd roadmap --close` flags and help text
- `.github/workflows/post-merge-close.yml`: new post-merge GitHub Actions workflow
- `tests/post-merge.test.mjs`, `tests/run-all.mjs`: new automated test suite
- `docs/issue-rules.md`: workflow documentation update
