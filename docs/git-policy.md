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
