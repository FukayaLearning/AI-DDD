---
id: ISS-0056-FEATURE
status: hold
category: TOOL
agreed: 2027-01-01
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/56
title: "Define loop engineering review modes and execution profiles"
title_ja: "ループエンジニアリングのレビューモードと実行プロファイルを定義する"
---

# ISS-0056-FEATURE: Define loop engineering review modes and execution profiles

## Request

Introduce loop-engineering execution profiles with explicit HITL, HOTL, and HOOTL review modes so AI can continue development without waiting for human intervention while humans review at a defined cadence and scope.

## Problem

- The current OpenSpec workflow assumes per-change human review and does not provide an explicit way to choose or record HITL/HOTL/HOOTL behavior.
- Different work units (single change, EPIC/release batch, autonomous goal) need different review boundaries, merge gates, and reports.
- It is unclear which skills invoke each mode and where the mode and review unit are recorded for CI and PR automation.
- HOTL and HOOTL need review reports that summarize specifications, product behavior, or issue flow without requiring review of every change.

## Expected State

- HITL, HOTL, and HOOTL are first-class review modes with explicit review units and human responsibilities:
  - HITL: normal `openspec-propose`; one change; humans review each change.
  - HOTL: new AI-DDD skill for EPIC/release work; initial human goal alignment, then AI handles multiple changes; humans review specification content and product behavior at batch completion or a periodic review boundary.
  - HOOTL: new AI-DDD skill for an autonomous larger goal; AI handles work; humans observe issue intake and consumption.
- Each loop run records its review mode and review unit so CI, branch protection, merge behavior, and reports can apply the correct policy.
- The three modes produce reports appropriate to their review boundary, including included changes, provisional decisions/TODOs, verification evidence, and open risks.

## Parameters

* [ ] 1. How the review mode is selected
  * [ ] Option A: By invoked skill and work unit (normal openspec-propose => HITL; EPIC/release skill => HOTL; autonomous skill => HOOTL) (Recommended: makes the review boundary explicit at invocation time and matches the current direction)
  * [ ] Option B: Repository-wide fixed setting
  * [ ] Option C: Per-issue/change configuration override
* [ ] 2. Where the mode and review unit are recorded
  * [ ] Option A: In the loop run and change metadata, echoed in PR title/body labels (Recommended: visible to CI and reviewers without external state)
  * [ ] Option B: Only in the skill invocation conversation
  * [ ] Option C: Only in GitHub Issue labels
* [ ] 3. What HOTL and HOOTL reports contain
  * [ ] Option A: Spec diff, provisional TODOs, verification evidence, behavior summary, and issue-flow summary (Recommended: allows review without opening every change)
  * [ ] Option B: Only a link to the PR and test results
  * [ ] Option C: One report per change
* [ ] 4. Entry points for HOTL and HOOTL
  * [ ] Option A: Add dedicated AI-DDD skills alongside the existing OpenSpec skills (Recommended: preserves the per-change OpenSpec workflow)
  * [ ] Option B: Extend existing OpenSpec skills with mode flags
  * [ ] Option C: Provide repository-local scripts only

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/56
- Recommended order: 1 of 5
- Depends on: none
- Related: #57, #58, #59, #60
- Agreed date: 2027-01-01
