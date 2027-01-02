# Proposal
Issue: ISS-0009-FEATURE

## Why

AI-DDD currently assumes `master` as the base branch without recording it in project configuration or prompting for it during `ai-ddd init`. Recording the base branch, explicitly recommending merge commits (`COMMIT_MESSAGES`) over squash merges (to preserve the merge executor in `author`), and defining the `ISS-<NNNN>-<TYPE>` + `Change:` commit subject format ensures the review target and merge actor are uniquely traceable across artifacts, CLI checks, and PR descriptions.

## What Changes

- Add `DEFAULT_BASE_BRANCH`, `VALID_MERGE_METHODS`, `DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT`, `normalizeBaseBranch`, `detectGitDefaultBranch`, and `formatMergeCommitSubject` in `src/config.js`, and extend `buildProjectConfig` / `loadProjectConfig` with optional `git: { baseBranch, mergeMethod, mergeCommitSubjectFormat }`.
- Add `--base-branch <name>` to `ai-ddd init` (interactive prompt defaulting to detected Git default branch, non-interactive fallback `"master"`), use `config.git.baseBranch` as default in `ai-ddd pr-scope` and `ai-ddd loop init`, and surface base branch and merge-commit guidance in generated `openspec/config.yaml` and `AGENTS.md`.
- Add `git` config to root `ai-ddd.config.json`, create `docs/git-policy.md` (+ `docs/git-policy.ja.md`) documenting merge commits vs squash, subject format, and solo/team branch protection (recording the live GitHub branch protection action item as a HOTL risk/TODO instead of mutating live repo settings), and update `AGENTS.md`, `CLAUDE.md` (+ `.ja.md`), and `.github/pull_request_template.md`.
- Add unit/CLI tests in `tests/git-policy.test.mjs` and register it in `tests/run-all.mjs`.
- Recorded decisions from `ISS-0009-FEATURE`:
  - Remediation 1 (Option A): Keep `master` as GitHub `default_branch` (already verified as `master`).
  - Remediation 2 (Option B): Solo branch protection enables required status checks (`pre-review-sync`) and bans force pushes/deletion without required approvals.
  - Parameter 1 (Option A): Keep `squash_merge_commit_message` at `COMMIT_MESSAGES`, discourage squash merges, and recommend merge commits.
  - Parameter 2 (Option B): Include `ISS-<NNNN>-<TYPE>` and `Change:` in the merge commit subject.

## Capabilities

### New Capabilities

*(None.)*

### Modified Capabilities

- `cli-installer`: Adds `--base-branch` initialization option, `git` configuration persistence/validation, config-driven base branch defaults in `pr-scope` and `loop init`, and base-branch/merge-commit guidance in generated `openspec/config.yaml` and `AGENTS.md`.
- `pre-review-sync`: Documents the base branch configuration, merge-commit recommendation (`COMMIT_MESSAGES`), subject format (`ISS-...` + `Change:`), and solo vs team branch protection policy in `docs/git-policy.md`, `AGENTS.md`, `CLAUDE.md`, and `.github/pull_request_template.md`.

## Impact

- Modified: `src/config.js`, `src/cli.js`, `src/installer.js`, `src/pr-scope.js`, `src/loop.js`, `ai-ddd.config.json`, `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `.github/pull_request_template.md`, `tests/run-all.mjs`.
- New: `docs/git-policy.md`, `docs/git-policy.ja.md`, `tests/git-policy.test.mjs`.
- Zero new dependencies. Live GitHub branch protection is NOT mutated automatically; documented as a human batch-review action item.
