# Design

## Context
See [proposal.md](./proposal.md) and `ISS-0009-FEATURE`. Currently `src/config.js` has no `git` configuration section, `src/pr-scope.js` and `src/cli.js` hardcode `master`, and `docs/git-policy.md` does not exist. Live GitHub inspection shows `default_branch: "master"`, `squash_merge_commit_message: "COMMIT_MESSAGES"`, and `master` is currently unprotected (HTTP 404).

## Goals / Non-Goals
- **Goals**: Record and validate `git.baseBranch`, `git.mergeMethod`, and `git.mergeCommitSubjectFormat` in `ai-ddd.config.json`; prompt/accept `--base-branch` during `ai-ddd init`; use configured base branch in `pr-scope` and `loop init`; document merge commit policy and solo/team branch protection.
- **Non-Goals**: Mutating live GitHub branch protection settings automatically (recorded as a human action item in the loop run); GitFlow `develop` -> `release` rules and batch exemptions (deferred to `ISS-0057-FEATURE`).

## Decisions
1. **Git configuration schema in `ai-ddd.config.json`**:
   ```json
   "git": {
     "baseBranch": "master",
     "mergeMethod": "merge",
     "mergeCommitSubjectFormat": "<summary> (ISS-<NNNN>-<TYPE>, Change: <change>)"
   }
   ```
   Defaults apply when `git` is absent so existing configs stay valid. `normalizeBaseBranch` rejects whitespace, control chars, `..`, leading/trailing `/` or `.`, and `.lock` suffixes.
2. **Git default branch detection**: `detectGitDefaultBranch(targetDir)` checks `git symbolic-ref --quiet --short refs/remotes/origin/HEAD`, then current branch `git rev-parse --abbrev-ref HEAD`, falling back to `"master"` when outside Git or detached.
3. **Subject formatting helper**: `formatMergeCommitSubject({ summary, issueId, change })` produces `<summary> (<issueId>, Change: <change>)` when both are provided (omitting missing metadata cleanly).
4. **Live branch protection boundary**: Do not mutate GitHub branch protection from an autonomous agent session; record the exact solo `gh api` command in `docs/git-policy.md` and log a high-visibility risk item in `docs/loops/epic-loop-engineering/state.json`.
