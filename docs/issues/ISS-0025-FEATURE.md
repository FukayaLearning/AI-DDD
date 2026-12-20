---
id: ISS-0025-FEATURE
status: proposed
category: QUAL
agreed: 2026-12-03
change: pr-scope-check
source: https://github.com/FukayaLearning/AI-DDD/issues/25
title: Check pull request scope and size
title_ja: PR のスコープとサイズを検査する
---

# ISS-0025-FEATURE: Check pull request scope and size

## Request
Enforce 1 PR = 1 change and mechanically surface upper bounds on review load.

## Problem
- "1 issue = 1 requirement = 1 change" is policy, yet CI does not detect when a PR includes multiple changes or unrelated edits.
- PR #14 was a large diff, placing burden on reviewers to separate substantive changes from incidental ones.
- There is no cap on changed files or lines, so review time grows proportionally with PR size.

## Expected State
- Fail in CI when a PR contains 2 or more active/archived changes.
- Warn when changed file or line counts exceed thresholds (e.g., 50 files / 2000 lines).
- Document "1 PR = 1 change" and the exception procedure in AGENTS.md / the PR template.
- Start with warnings and switch to failures once operation stabilizes.

## Parameters

* [x] 1. Initial threshold values (files / lines): Option A (50 files / 2000 lines)
  * [x] Option A: 50 files / 2000 lines (Recommended: realistic as an initial warning threshold given the scale of PR #14)
  * [ ] Option B: 20 files / 500 lines (Note: triggers frequent warnings even on small changes)
  * [ ] Option C: 100 files / 5000 lines (Note: misses large PRs)
* [x] 2. Exception criteria for allowing a PR with multiple changes: Option B (reason in PR body + `review:exception` label)
  * [ ] Option A: No exceptions (Note: blocks operation when dependent changes cannot be split)
  * [x] Option B: Record the reason in the PR body and allow with the `review:exception` label (Recommended: explicitly records and audits exceptions)
  * [ ] Option C: Always allow (Note: hollows out the 1 PR = 1 change policy)
* [x] 3. Whether evaluation can rely on local `git diff` to avoid GitHub API dependency: Option A (local `git diff`)
  * [x] Option A: Evaluate using local `git diff` (Recommended: high reproducibility and unaffected by API outages)
  * [ ] Option B: Evaluate using the GitHub API (Note: depends on PR metadata and reduces reproducibility)
  * [ ] Option C: Use both together (Note: complicates maintenance)

## Source
- Origin: 2026-12-02 review-load review
- Agreed date: 2026-12-03
