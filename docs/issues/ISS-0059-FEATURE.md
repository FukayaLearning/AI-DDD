---
id: ISS-0059-FEATURE
status: proposed
category: TOOL
agreed: 2027-01-01
change: loop-review-fix-merge-workflows
source: https://github.com/FukayaLearning/AI-DDD/issues/59
title: "Implement AI review, fix, and merge workflows for HITL/HOTL/HOOTL execution profiles"
title_ja: "HITL/HOTL/HOOTL実行プロファイル向けのAIレビュー・修正・マージを実装する"
---

# ISS-0059-FEATURE: Implement AI review, fix, and merge workflows for HITL/HOTL/HOOTL execution profiles

## Request

Implement the AI-DDD skills and automation that execute design, implementation, tests, independent AI review, fix cycles, PR creation, and mode-appropriate merging, while producing the review reports required by HITL/HOTL/HOOTL.

## Problem

- Existing OpenSpec skills focus on per-change authoring and manual execution; they do not define a complete loop that runs design, implementation, tests, and review/fix cycles autonomously.
- AI review can reinforce its own mistakes unless an independent review context checks specifications, design, code, and tests.
- Merge automation, retry limits, escalation, and reporting are not defined per review mode.
- HOTL/HOOTL need clear stopping conditions so AI continues without human waiting but does not loop indefinitely or merge unsafely.
- Current pre-review CI (`.github/workflows/pr-check.yml`) does not yet run `evidence --check` or `openspec validate --strict` (`ISS-0019-FEATURE`), leaving a gap before autonomous merging can be trusted.
- Per-step retry caps alone do not prevent runaway multi-change runs, excessive budget usage, or defective autonomous merges without a kill switch and revert procedure.

## Expected State

- Skills exist for HITL, HOTL, and HOOTL execution profiles and reuse existing OpenSpec artifacts and change evidence.
- AI performs design, implementation, and tests, invokes an independent AI reviewer, fixes blocking findings, and repeats until exit criteria are met or an escalation condition is reached.
- PR creation, review comments, merge targets, and reports respect the active review mode and branch strategy.
- Reports include the change list, specification/behavior summary, AI review findings and resolutions, verification evidence, TODO/provisional decisions, and any required human actions.
- Loop limits, retries, and escalation are explicit.
- Pre-review CI completeness gates (`ISS-0019-FEATURE`) are in place before enabling autonomous HOTL/HOOTL merges.
- Merge authority follows `ISS-0057#4` as the single source of truth, report schema/storage follows `ISS-0056#3,#5`, and review finding records align with `ISS-0008-CHORE`.
- Run-level budget limits (max changes, max iterations/time), a pause/kill switch, and a revert procedure for defective autonomous merges are defined.

## Parameters

* [x] 1. AI reviewer architecture: Option A (independent review subagent with fresh context)
  * [x] Option A: Independent review subagent with fresh context (Recommended: avoids self-confirmation and aligns with the existing 3-role model)
  * [ ] Option B: Same agent self-review with a separate checklist
  * [ ] Option C: Deterministic checks only, with no AI reviewer
* [x] 2. Loop exit and retry policy: Option A (exit on deterministic checks pass + no blocking findings + reports complete; capped retries with escalation)
  * [x] Option A: Exit when deterministic checks pass, no blocking review findings remain, and reports are complete; cap retries and escalate on repeated failures (Recommended: prevents infinite loops)
  * [ ] Option B: Continue until no findings of any severity remain
  * [ ] Option C: Stop after a fixed number of iterations regardless of findings
* [x] 3. Merge behavior for each mode (follows `ISS-0057#4` as the single source of truth for base-branch merge authority): Option A (HITL human merges each change; HOTL AI merges feature/EPIC and human approves batch to `master`; HOOTL AI merges to `master` under automated policy)
  * [x] Option A: HITL: human merges each change; HOTL: AI merges feature/EPIC branches and a human approves the batch to `master`; HOOTL: AI merges to `master` under automated policy (Recommended: maps merge authority to review mode)
  * [ ] Option B: All modes require human merge to `master`
  * [ ] Option C: AI merges everything after AI review
* [x] 4. Report and audit format (aligned with `ISS-0056#3,#5` report schema and storage): Option A (standard structured report per loop run, PR body summary, links to evidence)
  * [x] Option A: Standard structured report per loop run, a PR body summary, and links to evidence (Recommended: reviewable at HITL/HOTL boundaries and observable in HOOTL)
  * [ ] Option B: PR body only
  * [ ] Option C: Conversation output only
* [x] 5. Handling review feedback from humans: Option A (address feedback in same branch, re-run checks, record resolution without rewriting history)
  * [x] Option A: AI addresses feedback in the same branch, re-runs review/checks, and records the resolution without rewriting history (Recommended: keeps the review loop small and preserves evidence)
  * [ ] Option B: Open a new change for every human finding
  * [ ] Option C: Turn all feedback into a new issue only
* [x] 6. Loop budget limits, kill switch, and rollback policy for autonomous merges: Option A (configurable max changes/iterations, repository-level kill switch, explicit revert procedure)
  * [x] Option A: Enforce configurable max changes and max iterations per run, provide a repository-level pause/kill switch, and define an explicit revert procedure for defective autonomous merges (Recommended: prevents runaway loops and limits blast radius)
  * [ ] Option B: Retry cap only with manual rollback
  * [ ] Option C: No run-level cap

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/59
- Recommended order: 5 of 6 (AI-driven core track; after #56, #57, #19, #58)
- Depends on: #19, #56, #57, #58
- Related: #8, #18, #20, #60
- Agreed date: 2027-01-01
