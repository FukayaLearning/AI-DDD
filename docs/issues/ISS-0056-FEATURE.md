---
id: ISS-0056-FEATURE
status: proposed
category: TOOL
agreed: 2027-01-01
change: loop-engineering-profiles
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
- New platform meta terms (`Loop Engineering`, `HITL`, `HOTL`, `HOOTL`, `Execution Profile`, `Batch Branch`, `Provisional Specification`) are not yet registered in `docs/glossary.md` / `docs/glossary.ja.md`.
- Without aligning report storage and schema with `ISS-0018-FEATURE` (human review guide) and `ISS-0008-CHORE` (review feedback records), multiple overlapping report formats could emerge.
- Multi-change loops executed only in conversation context can hit session/context limits or diverge across supported agents (Claude Code, Antigravity, Hermes Agent, GitHub Copilot) without a clear split between agent skills and deterministic `ai-ddd` CLI state.

## Expected State

- HITL, HOTL, and HOOTL are first-class review modes with explicit review units and human responsibilities:
  - HITL: normal `openspec-propose`; one change; humans review each change.
  - HOTL: new AI-DDD skill for EPIC/release work; initial human goal alignment, then AI handles multiple changes; humans review specification content and product behavior at batch completion or a periodic review boundary.
  - HOOTL: new AI-DDD skill for an autonomous larger goal; AI handles work; humans observe issue intake and consumption.
- Each loop run records its review mode and review unit so CI, branch protection, merge behavior, and reports can apply the correct policy.
- The three modes produce reports appropriate to their review boundary, including included changes, provisional decisions/TODOs, verification evidence, and open risks.
- New platform meta terms (`Loop Engineering`, `HITL`, `HOTL`, `HOOTL`, `Execution Profile`, `Batch Branch`, `Provisional Specification`) are registered in `docs/glossary.md` and `docs/glossary.ja.md`.
- Report schema and storage align with `ISS-0018-FEATURE` and `ISS-0008-CHORE` so HITL review guides, review feedback records, and HOTL/HOOTL loop reports share a consistent foundation.
- Responsibilities are explicitly split between agent skills (reasoning and orchestration across agents) and deterministic `ai-ddd` CLI commands (loop state, checkpoints, and report validation) so multi-change loops survive session/context boundaries.

## Parameters

* [x] 1. How the review mode is selected: Option A (by invoked skill and work unit)
  * [x] Option A: By invoked skill and work unit (normal openspec-propose => HITL; EPIC/release skill => HOTL; autonomous skill => HOOTL) (Recommended: makes the review boundary explicit at invocation time and matches the current direction)
  * [ ] Option B: Repository-wide fixed setting
  * [ ] Option C: Per-issue/change configuration override
* [x] 2. Where the mode and review unit are recorded: Option A (loop run and change metadata, echoed in PR title/body labels)
  * [x] Option A: In the loop run and change metadata, echoed in PR title/body labels (Recommended: visible to CI and reviewers without external state)
  * [ ] Option B: Only in the skill invocation conversation
  * [ ] Option C: Only in GitHub Issue labels
* [x] 3. What HOTL and HOOTL reports contain: Option A (spec diff, provisional TODOs, verification evidence, behavior summary, issue-flow summary)
  * [x] Option A: Spec diff, provisional TODOs, verification evidence, behavior summary, and issue-flow summary (Recommended: allows review without opening every change)
  * [ ] Option B: Only a link to the PR and test results
  * [ ] Option C: One report per change
* [x] 4. Entry points for HOTL and HOOTL: Option A (dedicated AI-DDD skills alongside existing OpenSpec skills)
  * [x] Option A: Add dedicated AI-DDD skills alongside the existing OpenSpec skills (Recommended: preserves the per-change OpenSpec workflow)
  * [ ] Option B: Extend existing OpenSpec skills with mode flags
  * [ ] Option C: Provide repository-local scripts only
* [x] 5. Report storage location and schema alignment with `ISS-0018` / `ISS-0008`: Option A (unified persistent report location + PR body summary)
  * [x] Option A: Unified persistent report location (such as `docs/reviews/` or `docs/loops/`) plus PR body summary (Recommended: keeps HITL guides, feedback records, and HOTL/HOOTL reports on one durable foundation)
  * [ ] Option B: Separate format and location per loop run
  * [ ] Option C: PR body only
* [x] 6. Responsibility split between agent skills and deterministic `ai-ddd` CLI state: Option A (skills = reasoning/orchestration, `ai-ddd` CLI = deterministic state/checkpoints/report validation)
  * [x] Option A: Skills handle reasoning and orchestration while `ai-ddd` CLI deterministically manages loop state, checkpoints, and report validation (Recommended: survives context limits and reduces differences across agents)
  * [ ] Option B: Skills only, with state kept in conversation or ad-hoc markdown
  * [ ] Option C: CLI scripts only

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/56
- Recommended order: 1 of 6 (AI-driven core track; see overall roadmap sequence)
- Depends on: none
- Related: #8, #9, #18, #19, #57, #58, #59, #60
- Agreed date: 2027-01-01
