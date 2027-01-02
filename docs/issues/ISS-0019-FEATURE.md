---
id: ISS-0019-FEATURE
status: proposed
category: TOOL
agreed: 2026-12-02
change: pre-review-ci-completeness-gates
source: https://github.com/FukayaLearning/AI-DDD/issues/19
title: Extend the pre-review CI gate with artifact completeness checks
title_ja: レビュー前 CI ゲートに成果物完全性検査を追加する
---

# ISS-0019-FEATURE: Extend the pre-review CI gate with artifact completeness checks

## Request
Catch every defect that can be checked mechanically in CI before a human reviews the PR.

## Problem
- The current CI only runs roadmap/base sync, `npm test`, and `npm run verify:examples`.
- `ai-ddd evidence --check` (existence and labels of `[verify]` evidence) is not in CI.
- `openspec validate --strict` is not in CI.
- i18n staleness (translation check in `ai-ddd verify`) is not run against the root repository.
- Broken relative links in docs, `AGENTS.md` vs. `CLAUDE.md` synchronization, and traceability matrix freshness are not checked.
- These defects are sometimes only discovered during human review.

## Expected Outcome
- Add the following to `.github/workflows/pr-check.yml`:
  - `ai-ddd evidence --check --target .` (when an active change exists)
  - `openspec validate --strict` (when an active change exists)
  - `ai-ddd trace --check` (included in `verify` for examples, but explicitly check matrix freshness)
  - i18n staleness check (when root translations exist)
  - docs link check
  - `diff AGENTS.md CLAUDE.md` (synchronization)
- Report file and line on failure.
- Because the root uses `spec-driven` rather than the 4-layer structure, restrict the scope using something like `verify --profile docs`.

## Parameters

* [x] 1. Design of the root profile (full `verify` vs. docs/i18n/roadmap only): Option B (profile limited to docs/i18n/roadmap/evidence)
  * [ ] Option A: Run full `verify` (Note: causes false positives because the root does not use the 4-layer structure)
  * [x] Option B: Provide a profile limited to docs/i18n/roadmap/evidence (Recommended: avoids false positives and serves as a pre-review gate)
  * [ ] Option C: Do not provide a profile; list individual commands (Note: makes CI maintenance cumbersome)
* [x] 2. How to handle `evidence --check` on PRs with no active change: Option B (skip and log the skip)
  * [ ] Option A: Always run and fail (Note: causes unnecessary failures on PRs with no change)
  * [x] Option B: Skip when no active change exists and log the skip (Recommended: avoids unnecessary failures while keeping execution status visible)
  * [ ] Option C: Always skip (Note: misses missing evidence)
* [x] 3. Scope of the docs link check: Option B (README / docs / openspec specs / examples)
  * [ ] Option A: README only (Note: misses broken links in docs/specs)
  * [x] Option B: README / docs / openspec specs / examples (Recommended: checks all documents referenced during review)
  * [ ] Option C: docs only (Note: misses README and specs)

## Source
- Origin: 2026-12-02 review-load review
- Agreed: 2026-12-02
