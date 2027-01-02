# Git Base Branch & Merge Policy

This document records AI-DDD's base branch configuration, merge commit traceability policy, and solo vs team branch protection guidance (origin: `ISS-0009-FEATURE`).

## 1. Base Branch Configuration

- The authoritative base branch is recorded in `ai-ddd.config.json` under `git.baseBranch` (this repository: `master`).
- `ai-ddd init --base-branch <name>` records the base branch (interactive mode defaults to the detected Git default branch and falls back to `master` when not under Git).
- `ai-ddd pr-scope` defaults `--base` to `origin/<git.baseBranch>`, and `ai-ddd loop init` defaults `--base` to `<git.baseBranch>`.
- Live GitHub `default_branch` for `FukayaLearning/AI-DDD` is `master` (verified).

## 2. Merge Commit Policy & Actor Traceability

| Merge method | `author` | `committer` | Merge executor traceable? | Policy |
| :--- | :--- | :--- | :--- | :--- |
| Merge commit | Merge executor | `web-flow` | Yes | **Recommended** |
| Squash merge | PR author | `web-flow` | No | Discouraged |
| Rebase merge | PR author | `web-flow` | No | Discouraged |

- Keep GitHub's `squash_merge_commit_message` set to `COMMIT_MESSAGES` (do not set `PR_BODY`, which clutters history with lengthy PR descriptions).
- Use **merge commits** when merging pull requests into the base branch so `author` matches the actor who approved and executed the merge.
- **Minimum merge commit subject format**:
  ```text
  <summary> (ISS-<NNNN>-<TYPE>, Change: <change>)
  ```
  Example: `Add base branch policy (ISS-0009-FEATURE, Change: base-branch-and-merge-policy)`.

## 3. Branch Protection (Solo vs Team Operation)

- **Solo operation (recommended for this repository — `ISS-0009-FEATURE` Option B)**: Do not enforce required pull request approving reviews (a solo maintainer has no extra approver). Enable only:
  - Required status check: `pre-review-sync` (`strict: true`)
  - Block force pushes (`allow_force_pushes: false`)
  - Block branch deletion (`allow_deletions: false`)
- **Team operation**: Additionally enable required approving reviews (`required_approving_review_count >= 1`) matching team review policy.

### Applying Solo Branch Protection (Human Action on GitHub)

Run the following command manually with repository admin credentials:

```bash
gh api --method PUT repos/FukayaLearning/AI-DDD/branches/master/protection \
  --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["pre-review-sync"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF
```

## 4. Branch Strategy, Batch Exemptions & HOOTL Merge Authority (`ISS-0057-FEATURE`)

- **GitFlow-style branch progression (`ISS-0057#1` Option B, `ISS-0057#3` Option A)**:
  - `feature/*` / `hotfix/*` / `chore/*` contain 1 change each and merge into `develop` (or an internal `epic/*` branch).
  - `develop` is the source for `release/*` branches.
  - `release/*` is the **final human review unit** for `HOTL` batch PRs targeting `<git.baseBranch>` (`master`); `epic/*` branches are internal integration branches.
- **Batch PR scope exemption (`ISS-0057#2` Option A, `#6` Option A)**:
  - Multi-change PRs pass `ai-ddd pr-scope` ONLY when the head branch matches `git.batchBranchPatterns` (default `["epic/*", "release/*"]`) **AND** either the `loop:batch` / `batch:hotl` label (`--batch-label`) or valid `Mode: HOTL|HOOTL` + `Review-Unit:` PR body metadata is present.
  - Exempted batch PRs report `[Batch Branch Scope]` and informational `[Batch PR Size Summary]` instead of `[PR Size Warning]`.
  - Automated `chore/close-issue-*` follow-up PRs may archive multiple batch changes (`archive/...`) with `[Post-Merge Archive Scope]`, but still fail if mixed with any active non-archive change.
- **Incremental `openspec sync` timing (`ISS-0057#7` Option A)**:
  - Run `openspec sync` per feature before merging into `epic/*` or `release/*` so spec conflicts are resolved incrementally.
- **Mode-aware post-merge follow-up PRs (`ISS-0057#5` Option A)**:
  - `HITL` and `HOTL` follow-up PRs remain open for human merge; `HOOTL` follow-up PRs may auto-merge when `git.postMergeFollowupMerge.HOOTL` is `"auto"`.
- **HOOTL base-branch merge authority (`ISS-0057#4` Option A — single source of truth)**:
  - Autonomous merges into `<git.baseBranch>` are governed solely by `git.hootlMergePolicy` (`enabled`, `requireStrictCi`, `auditLogPath`), requiring all strict automated gates to pass and writing an audit log entry. It is disabled by default (`enabled: false`).

