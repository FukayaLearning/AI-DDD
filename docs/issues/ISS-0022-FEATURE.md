---
id: ISS-0022-FEATURE
status: proposed
category: TOOL
agreed: 2026-12-02
change: roadmap-status-integrity
source: https://github.com/FukayaLearning/AI-DDD/issues/22
title: Check issue status against undecided parameters and archived changes
title_ja: 課題 status・パラメーター・変更 archive の整合を検査する
---

# ISS-0022-FEATURE: Check issue status against undecided parameters and archived changes

## Request
Verify mechanically that `ready` issues have no undecided parameters remaining, that `proposed`/`review` changes are not already archived, and that `done` changes are archived.

## Problem
- The current `ai-ddd roadmap --check` only checks front-matter value domains and the existence of `change`.
- ISS-0010 is `proposed` even though its change is archived, and ISS-0015/0017 are `review` even though they are archived. This cannot be detected mechanically.
- ISS-0005 through ISS-0012 are `ready` but still have unchecked parameter checkboxes.
- When an issue marked ready to start still carries undecided parameters, proposals and implementations end up being reworked.

## Expected State
- Add the following to `ai-ddd roadmap --check`:
  - Issues with `status: ready` must have no unchecked items (`- [ ]`) remaining in the `Parameters` (`パラメーター`) section.
  - The `change` of issues with `status: proposed` / `review` must be active (not archived).
  - The `change` of issues with `status: done` must be archived.
- Report violations with exit code 1, identifying the file, item, and expected state.
- Return machine-readable results with `--json`.

## Parameters

* [x] 1. Handling of undecided parameters for statuses other than `ready` (such as `hold`): Option A (check `ready` only)
  * [x] Option A: Check `ready` only (Recommended: targets only issues marked ready to start, keeping the check's intent clear)
  * [ ] Option B: Check undecided parameters for all statuses (Note: fails on issues still under consideration and breaks normal operation)
* [x] 2. Whether to allow `done` with an empty `change` (documentation-only issues): Option A (allow it)
  * [x] Option A: Allow it (Recommended: lets documentation-only issues be completed without forcing unnecessary changes)
  * [ ] Option B: Disallow it (Note: requires dummy changes for documentation-only issues)
* [x] 3. How to handle stale statuses on existing issues during this migration (manual fix / grandfather clause): Option A (fix manually)
  * [x] Option A: Fix manually (Recommended: one-time migration without introducing a mechanical grandfather clause)
  * [ ] Option B: Introduce a grandfather clause (Note: leaves stale statuses behind and lowers trust in the check)
  * [ ] Option C: Do not introduce the check (Note: stale statuses cannot be detected)

## Source
- Origin: 2026-12-02 review-load review
- Agreed date: 2026-12-02
