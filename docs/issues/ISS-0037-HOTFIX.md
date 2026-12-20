---
id: ISS-0037-HOTFIX
status: proposed
category: BUG
agreed: 2026-12-20
change: hotfix-close-issue-on-bot-merge
source: https://github.com/FukayaLearning/AI-DDD/issues/37
title: Explicitly close GitHub Issues after bot merges follow-up PR
title_ja: マージ後パイプラインが bot マージ時に GitHub Issue を明示クローズする
---

# ISS-0037-HOTFIX: Explicitly close GitHub Issues after bot merges follow-up PR

## Request

Ensure `.github/workflows/post-merge-close.yml` reliably closes linked GitHub Issues when the automated follow-up PR is merged into `master` by `github-actions[bot]`.

## Problem

- In PR #35 / follow-up PR #36, `Closes #34` was correctly parsed by GitHub (`closingIssuesReferences` listed `#34`), and PR #36 was merged into `master` by `app/github-actions` (`GITHUB_TOKEN`).
- However, GitHub does not trigger built-in `Closes #N` auto-close when a PR is merged using `GITHUB_TOKEN`, leaving Issue #34 `OPEN` even though `ISS-0034-FEATURE` was marked `done`, archived, and removed from `docs/roadmap*.md`.

## Expected State

- After `gh pr merge` merges the follow-up PR directly into `master`, `.github/workflows/post-merge-close.yml` explicitly closes each GitHub Issue number in `githubIssueNumbers` using `gh issue close`.
- If `--auto` is used (waiting for checks/reviews), keep `Closes #N` in the follow-up PR body and emit a warning if auto-merge is queued rather than immediately merged.
- Merging this HOTFIX PR verifies the fix live on Issue #37 (and closes Issue #34 via `Closes #34` in the HOTFIX PR body).

## Parameters

* [x] 1. How to close GitHub Issues when the follow-up PR is merged by `github-actions[bot]`: Option A (call `gh issue close` explicitly after immediate `gh pr merge` succeeds)
  * [x] Option A: Call `gh issue close` explicitly for every number in `githubIssueNumbers` immediately after `gh pr merge` succeeds (Recommended: works with built-in `GITHUB_TOKEN` and existing `issues: write` permission without extra secrets)
  * [ ] Option B: Switch workflow authentication to a PAT or GitHub App token (Note: requires secret provisioning and rotation)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/37
- Related: https://github.com/FukayaLearning/AI-DDD/issues/34, https://github.com/FukayaLearning/AI-DDD/pull/36
- Agreed date: 2026-12-20
