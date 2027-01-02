---
id: ISS-0057-FEATURE
status: proposed
category: ARCH
agreed: 2027-01-01
change: branch-strategy-and-batch-scope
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
- Product behavior should reference the configured base branch (from `ISS-0009-FEATURE`, e.g., `master` or `main`) rather than hardcoding `master`.
- `ISS-0009-FEATURE` notes that GitHub required approvals cannot be enforced under solo operation; branch protection and merge actor traceability must account for both solo and team setups.
- When a merged batch PR contains multiple changes, the `post-merge-close` follow-up PR (`chore/close-issue-pr-<N>`) archives multiple changes at once and will be rejected by `pr-scope` unless explicitly handled.
- Batch PRs frequently exceed `PR Size Warning` thresholds (50 files / 2000 lines), and `openspec sync` timing during HOTL multi-change integration is undefined.

## Expected State

- `master` is the release/agreement branch; feature/hotfix/chore branches contain one change; EPIC branches group related changes; release branches group changes for a target release period.
- `develop`, if retained, is a preview/integration branch and is not a promotion source for per-change human review.
- EPIC/release batch branches can be explicitly exempted from `1 PR = 1 change` through an allowlist and explicit batch marker, while normal PRs stay strict; all other checks still run.
- HITL uses per-change promotion, HOTL uses EPIC/release batch review, and HOOTL automation and `master` protection follow an explicit policy.
- Existing CI and post-merge behavior respect the active review mode and do not bypass the intended human gate.
- Product rules reference the configured base branch (aligned with `ISS-0009-FEATURE`) rather than hardcoding `master`, and define policies compatible with both solo operation (no extra approver) and team operation.
- `post-merge-close` follow-up PRs (`chore/close-issue-pr-<N>`) archiving multiple changes from a merged batch PR pass `pr-scope` cleanly under an explicit, auditable rule.
- Batch PR size warnings and `openspec sync` timing during HOTL multi-change integration are explicitly defined.
- Parameter 4 serves as the single source of truth for HOOTL base-branch merge authority (referenced by `ISS-0059-FEATURE`).

## Parameters

* [x] 1. Role of `develop`: Option B (GitFlow-style; `develop` is the source for `release` branches, and `release` is the final human review unit)
  * [ ] Option A: Preview/integration only, or remove it; `master` PR heads are feature/EPIC/release branches (Recommended: keeps batch diffs clean and avoids accumulation)
  * [x] Option B: GitFlow-style; `develop` is the source for release branches, and `release` is the final human review unit
  * [ ] Option C: Keep the current feature -> `develop` -> `master` flow and allow release-level batch PRs
* [x] 2. How EPIC/release batch branches are exempted from `pr-scope`: Option A (config allowlist + explicit PR batch marker/label)
  * [x] Option A: Config allowlist for branch patterns plus an explicit PR batch marker/label; still report included changes and run all other checks (Recommended: keeps exemptions explicit and auditable)
  * [ ] Option B: Branch-name pattern only
  * [ ] Option C: Generic `review:exception` label and reason
* [x] 3. Which HOTL branch is the final human review unit when both EPIC and release are used: Option A (`release` is the final unit; EPIC is internal integration)
  * [x] Option A: `release` is the final unit; EPIC is internal integration (Recommended: avoids double approval)
  * [ ] Option B: EPIC is the final unit; release only collects approved EPICs
  * [ ] Option C: Both can independently require approval
* [x] 4. HOOTL `master` merging and branch protection (single source of truth; referenced by `ISS-0059`): Option A (explicit automation policy/bypass with strict automated gates and audit log)
  * [x] Option A: Explicit automation policy/bypass with strict automated gates and audit log (Recommended if HOOTL must merge to `master` automatically)
  * [ ] Option B: `master` remains always human-gated; HOOTL auto-merges to a separate branch and a human periodically promotes
  * [ ] Option C: Relax `master` protection to automated gates for all modes
* [x] 5. Handling of post-merge follow-up PRs: Option A (mode-aware; human merge for HITL/HOTL, automatic merge for HOOTL)
  * [x] Option A: Mode-aware; require human merge for HITL/HOTL and allow automatic merge for HOOTL (Recommended: preserves the human gate while keeping HOOTL autonomous)
  * [ ] Option B: Always automatic
  * [ ] Option C: Always human-merged
* [x] 6. Handling of `post-merge-close` follow-up PRs archiving multiple changes and batch PR size warnings: Option A (allow audited `chore/close-issue-*` multi-change archive PRs in `pr-scope`, report batch size as informational summary)
  * [x] Option A: Allow audited `chore/close-issue-*` multi-change archive PRs in `pr-scope` and report batch PR size metrics as an informational summary (Recommended: prevents post-merge follow-up PRs from failing while preserving visibility)
  * [ ] Option B: Manually add `review:exception` to each follow-up PR
  * [ ] Option C: Split follow-up PRs per change
* [x] 7. Timing of `openspec sync` during HOTL multi-change integration: Option A (run `openspec sync` per feature before merging into EPIC/release)
  * [x] Option A: Run `openspec sync` per feature before merging into EPIC/release and resolve spec conflicts incrementally (Recommended: keeps conflicts small and traceable)
  * [ ] Option B: Batch `openspec sync` once at batch completion
  * [ ] Option C: Skip sync and archive only on base merge

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/57
- Recommended order: 2 of 6 (AI-driven core track; align base branch and solo protection policy with #9)
- Depends on: #56
- Related: #9, #19, #58, #59, #60
- Agreed date: 2027-01-01
