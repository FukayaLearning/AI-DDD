---
id: ISS-0059-FEATURE
status: hold
category: TOOL
agreed: 2027-01-01
change:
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

## Expected State

- Skills exist for HITL, HOTL, and HOOTL execution profiles and reuse existing OpenSpec artifacts and change evidence.
- AI performs design, implementation, and tests, invokes an independent AI reviewer, fixes blocking findings, and repeats until exit criteria are met or an escalation condition is reached.
- PR creation, review comments, merge targets, and reports respect the active review mode and branch strategy.
- Reports include the change list, specification/behavior summary, AI review findings and resolutions, verification evidence, TODO/provisional decisions, and any required human actions.
- Loop limits, retries, and escalation are explicit.

## Parameters

* [ ] 1. AI reviewer architecture
  * [ ] Option A: Independent review subagent with fresh context (Recommended: avoids self-confirmation and aligns with the existing 3-role model)
  * [ ] Option B: Same agent self-review with a separate checklist
  * [ ] Option C: Deterministic checks only, with no AI reviewer
* [ ] 2. Loop exit and retry policy
  * [ ] Option A: Exit when deterministic checks pass, no blocking review findings remain, and reports are complete; cap retries and escalate on repeated failures (Recommended: prevents infinite loops)
  * [ ] Option B: Continue until no findings of any severity remain
  * [ ] Option C: Stop after a fixed number of iterations regardless of findings
* [ ] 3. Merge behavior for each mode
  * [ ] Option A: HITL: human merges each change; HOTL: AI merges feature/EPIC branches and a human approves the batch to `master`; HOOTL: AI merges to `master` under automated policy (Recommended: maps merge authority to review mode)
  * [ ] Option B: All modes require human merge to `master`
  * [ ] Option C: AI merges everything after AI review
* [ ] 4. Report and audit format
  * [ ] Option A: Standard structured report per loop run, a PR body summary, and links to evidence (Recommended: reviewable at HITL/HOTL boundaries and observable in HOOTL)
  * [ ] Option B: PR body only
  * [ ] Option C: Conversation output only
* [ ] 5. Handling review feedback from humans
  * [ ] Option A: AI addresses feedback in the same branch, re-runs review/checks, and records the resolution without rewriting history (Recommended: keeps the review loop small and preserves evidence)
  * [ ] Option B: Open a new change for every human finding
  * [ ] Option C: Turn all feedback into a new issue only

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/59
- Recommended order: 4 of 5
- Depends on: #56, #57, #58
- Related: #60
- Agreed date: 2027-01-01
