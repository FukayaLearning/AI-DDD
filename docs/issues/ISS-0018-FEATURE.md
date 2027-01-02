---
id: ISS-0018-FEATURE
status: proposed
category: TOOL
agreed: 2026-12-02
change: human-review-guide-generator
source: https://github.com/FukayaLearning/AI-DDD/issues/18
title: Generate a human review guide and PR body from change artifacts
title_ja: アーカイブ後の PR に人間レビューガイドと PR 本文を自動生成する
---

# ISS-0018-FEATURE: Generate a human review guide and PR body from change artifacts

## Request
Provide reviewers with a consistent view of a change's intent, mapping between requirements and diffs, review checkpoints, and reading order derived from the change artifacts. Eliminate the overhead of reconstructing context on every review.

## Problem
- Post-archive PRs contain proposal / specs / design / test-plan / tasks / evidence / code diffs / main specs sync, but the reading order and review checkpoints are not stated explicitly.
- There is no PR template, so PR body quality varies by author (AI).
- PR #14 has a large diff, forcing humans to manually cross-reference which requirement maps to which file via the traceability matrix.
- The 3-role workflow includes an independent review, but no checkpoint checklist for human review is defined.

## Expected Outcome
- `ai-ddd review --write --change <name>` generates `openspec/changes/<change>/evidence/review-guide.md` (`docs/reviews/<change>/guide.md` after archiving).
- Contents: Issue / Change, list of requirements and scenarios, REQ→implementation/test file mapping, link to the evidence index, recommended reading order, review checkpoint checklist (spec leakage, UL alignment, test validity, evidence, translations, layer dependencies), and guidance for collapsing generated artifacts.
- Add `.github/PULL_REQUEST_TEMPLATE.md` requiring Issue / Change / base / review order / checklist / link to evidence.
- Even when the PR body is auto-generated, keep it editable by humans.

## Parameters

* [x] 1. Output destination: Option B (`docs/reviews/<change>/guide.md`)
  * [ ] Option A: `evidence/review-guide.md` in the change directory (Note: hard to reference after archiving)
  * [x] Option B: `docs/reviews/<change>/guide.md` (Recommended: persists after archiving and can be referenced from the PR)
  * [ ] Option C: PR body only (Note: can be edited or deleted)
* [x] 2. Generation timing: Option C (generate via explicit command)
  * [ ] Option A: Auto-generate after archiving (Note: makes archive heavier and reviewing generated content harder)
  * [ ] Option B: Generate at PR creation (Note: must be run every time a PR is created)
  * [x] Option C: Generate via explicit command (Recommended: allows the author to inspect the content before attaching it to the PR)
* [x] 3. Whether to auto-post to the PR body or only generate a file: Option B (generate file only; PR body is summary and link)
  * [ ] Option A: Auto-post to the PR body (Note: requires managing edit permissions and timing for the PR body)
  * [x] Option B: Generate a file only, and keep the PR body as a summary and link (Recommended: puts details in the guide and avoids bloating the PR body)
* [x] 4. Division of responsibilities for checklist items that can be mechanically checked (N2/N4): Option B (delegate mechanically checkable items to CI)
  * [ ] Option A: Put everything in the guide for humans to verify (Note: pushes mechanically checkable items onto humans)
  * [x] Option B: Delegate mechanically checkable items to CI and focus the guide on human checks (Recommended: reduces review load and avoids duplication)

## Source
- Origin: 2026-12-02 review-load review
- Agreed: 2026-12-02
