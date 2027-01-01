---
id: ISS-0057-FEATURE
status: hold
category: ARCH
agreed: 2027-01-01
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/57
title: "Rationalize branch strategy and batch-branch exceptions for loop engineering"
title_ja: "ループエンジニアリング向けにブランチ戦略とバッチブランチ例外を整理する"
---

# ISS-0057-FEATURE: Rationalize branch strategy and batch-branch exceptions for loop engineering

## Request

Define a branch strategy that allows AI to work and merge automatically up to integration branches while keeping `master` as the human approval gate where required, and let EPIC/release batch branches contain multiple changes without weakening ordinary `1 PR = 1 change` enforcement.

## Problem

- Accumulating many changes on `develop` makes it impossible to split `develop -> master` into change-sized PRs.
- `pr-scope` rejects PRs with multiple OpenSpec changes; EPIC/release batch PRs need an explicit, auditable exemption.
- It is unclear how EPIC and release branches differ, how `develop` should be used, and how HOOTL can auto-merge to `master` when branch protection requires human review.
- The current post-merge closure can auto-merge follow-up PRs to `master`, conflicting with a strict human gate.

## Expected State

- `master` is the release/agreement branch; feature/hotfix/chore branches contain one change; EPIC branches group related changes; release branches group changes for a target release period.
- `develop`, if retained, is a preview/integration branch and is not a promotion source for per-change human review.
- EPIC/release batch branches can be explicitly exempted from `1 PR = 1 change` through an allowlist and explicit batch marker, while normal PRs stay strict; all other checks still run.
- HITL uses per-change promotion, HOTL uses EPIC/release batch review, and HOOTL automation and `master` protection follow an explicit policy.
- Existing CI and post-merge behavior respect the active review mode and do not bypass the intended human gate.

## Parameters

* [ ] 1. Role of `develop`
  * [ ] Option A: Preview/integration only, or remove it; `master` PR heads are feature/EPIC/release branches (Recommended: keeps batch diffs clean and avoids accumulation)
  * [ ] Option B: GitFlow-style; `develop` is the source for release branches, and `release` is the final human review unit
  * [ ] Option C: Keep the current feature -> `develop` -> `master` flow and allow release-level batch PRs
* [ ] 2. How EPIC/release batch branches are exempted from `pr-scope`
  * [ ] Option A: Config allowlist for branch patterns plus an explicit PR batch marker/label; still report included changes and run all other checks (Recommended: keeps exemptions explicit and auditable)
  * [ ] Option B: Branch-name pattern only
  * [ ] Option C: Generic `review:exception` label and reason
* [ ] 3. Which HOTL branch is the final human review unit when both EPIC and release are used
  * [ ] Option A: `release` is the final unit; EPIC is internal integration (Recommended: avoids double approval)
  * [ ] Option B: EPIC is the final unit; release only collects approved EPICs
  * [ ] Option C: Both can independently require approval
* [ ] 4. HOOTL `master` merging and branch protection
  * [ ] Option A: Explicit automation policy/bypass with strict automated gates and audit log (Recommended if HOOTL must merge to `master` automatically)
  * [ ] Option B: `master` remains always human-gated; HOOTL auto-merges to a separate branch and a human periodically promotes
  * [ ] Option C: Relax `master` protection to automated gates for all modes
* [ ] 5. Handling of post-merge follow-up PRs
  * [ ] Option A: Mode-aware; require human merge for HITL/HOTL and allow automatic merge for HOOTL (Recommended: preserves the human gate while keeping HOOTL autonomous)
  * [ ] Option B: Always automatic
  * [ ] Option C: Always human-merged

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/57
- Recommended order: 2 of 5
- Depends on: #56
- Related: #58, #59, #60
- Agreed date: 2027-01-01
