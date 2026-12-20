# Design

## Context
See `proposal.md` and `ISS-0037-HOTFIX`. PR #36 proved `closingIssuesReferences` parsed `Closes #34` properly, yet GitHub did not emit a `closed` event on Issue #34 because `mergedBy` was `app/github-actions` (`GITHUB_TOKEN`).

## Decision
After `gh pr merge "$PR_URL" --merge --delete-branch` succeeds in `.github/workflows/post-merge-close.yml`, iterate through `.githubIssueNumbers[]?` from `$RUNNER_TEMP/close-result.json` and run:
```sh
gh issue close "$ISSUE_NUM" --repo "$REPO" --comment "Closed by automated post-merge PR ${PR_URL} (for PR #${PR_NUMBER})."
```
Verify whether the PR is actually `MERGED` via `gh pr view` before closing issues (so a failed or queued merge never closes an issue prematurely). When `allow_auto_merge` is `true`, `--auto` may defer the merge, so emit a warning if the PR state is not yet `MERGED` while retaining `Closes #N` in the PR body.
