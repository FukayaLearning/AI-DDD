---
id: ISS-0009-FEATURE
status: ready
category: QUAL
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/9
title: Determine the base branch and build initialization hearing and merge method into the product
title_ja: ベースブランチを確定し、初期化時のヒアリングとマージ方式を製品に組み込む
---

# ISS-0009-FEATURE: Determine the base branch and build initialization hearing and merge method into the product

## Request

When applying AI-DDD to a repository, we want it to confirm the base branch first so the review target is uniquely determined.

## Issue

- `default_branch` of `FukayaLearning/AI-DDD` is `feat/strengthen-ddd-model-integrity` (a feature branch), 1 commit behind `master`. The assumption that `master` is the base branch contradicts the GitHub setting.
- `master` has no branch protection, so neither required approvals nor banning direct pushes is enforced mechanically.
- The base branch is not recorded in project configuration.

## Commit Method and author / committer Semantics Confirmed by Measurement

| Merge method | author | committer | Is the actor traceable? |
| :-- | :-- | :-- | :-- |
| Merge commit | Person who performed the merge | `web-flow` | Yes |
| Squash | Pull request author | `web-flow` | No |

PR #3 and PR #4 used merge commits, with author = `FukayaTakashi` = `merged_by`, which is consistent.

## Expected State

- Ask for the base branch during `ai-ddd init` and record it in project configuration. Define the default when unspecified and the behavior when not under Git.
- Explicitly recommend the merge commit method (because squash erases the approver = merge executor from history).
- Make the base branch name consistently referenceable across artifacts, review records, and pull request descriptions.

## Remediation Needed in This Repository

* [ ] Restore GitHub's `default_branch` to `master`
  * [ ] Current state: `master` as of 2026-12-02 (confirmed)
  * [ ] Option A: Keep `master` (Recommended: Matches the base branch assumption and GitHub configuration)
  * [ ] Option B: Use another branch as base (Note: Requires updating existing assumptions and artifact references)
* [ ] Decide whether to enable branch protection (since operation uses solo approval, whether required approvals can actually be enforced needs discussion)
  * [ ] Option A: Enforce required approvals (Note: Solo operation lacks an extra approver, so the workflow cannot run)
  * [ ] Option B: Enable only required status checks and ban force pushes / deletion (Recommended: Works in solo operation and aligns with the single merge agreement gate policy)
  * [ ] Option C: Do not configure it (Note: Cannot mechanically prevent direct pushes or deletion)

## Parameters

* [ ] 1. Should `squash_merge_commit_message` be set to `PR_BODY`? Because PR bodies are growing longer to assist review, there is concern that merge commit messages would become cluttered, so keeping `COMMIT_MESSAGES` may be more appropriate.
  * [ ] Option A: Keep `COMMIT_MESSAGES` (Recommended: PR bodies are long and clutter history; discourage squash itself and recommend merge commits)
  * [ ] Option B: Set to `PR_BODY` (Note: Lengthy PR bodies end up in merge commits and clutter history)
  * [ ] Option C: Set to `PR_TITLE` (Note: Loses information from the body)
* [ ] 2. Decide the minimum information to include in merge commit messages (Issue ID / PR number)
  * [ ] Option A: GitHub default only (Note: Cannot trace Issue ID / change name from history)
  * [ ] Option B: Add `ISS-...` and `Change:` to the subject (Recommended: Allows tracing issue and change from history)
  * [ ] Option C: Add `Issue:` / `Change:` / PR number to the body (Note: More informative, but not visible on the first line of history)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/9
- Agreed date: 2026-11-30
