---
id: ISS-0023-CHORE
status: proposed
category: TOOL
agreed: 2026-12-02
change: reduce-generated-diff-noise
source: https://github.com/FukayaLearning/AI-DDD/issues/23
title: Reduce generated-artifact diff noise in pull requests
title_ja: 生成物の差分ノイズを削減する
---

# ISS-0023-CHORE: Reduce generated-artifact diff noise in pull requests

## Request
Keep reviewers from being buried in generated-artifact diffs so they can focus on substantive changes.

## Problem
- `docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, and translation files produce large diffs in PRs.
- Without configuration to collapse generated files on GitHub, humans have to scroll through every line.
- CI already checks roadmap regeneration diffs, but the noise remains in the PR UI.

## Expected State
- Add `.gitattributes` and set `linguist-generated=true` on generated files.
- Targets: `docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, translations under `openspec/specs/**/spec.*.md`, and `**/*.ja.md` translations (as needed).
- Verify that generated files have a "do not edit" comment at the top (roadmap and matrix already do).
- State clearly in the PR template (N1) that generated files are collapsed and diff review is delegated to source files and CI regeneration checks.

## Parameters

* [x] 1. Whether to treat translation files as generated artifacts (collapsing them risks missing issues when humans review translations): Option B (do not collapse translation files)
  * [ ] Option A: Collapse them (Note: risks being overlooked when humans review translation meaning)
  * [x] Option B: Do not collapse them (Recommended: translations are subject to human semantic review and their diffs should remain visible)
* [x] 2. Whether to place `linguist-generated` targets in a repository-wide `.gitattributes` or `docs/.gitattributes`: Option A (repository-root `.gitattributes`)
  * [x] Option A: `.gitattributes` at the repository root (Recommended: targets span multiple directories and can be managed in one place)
  * [ ] Option B: `docs/.gitattributes` (Note: makes it harder to cover translations under `openspec/specs`)
  * [ ] Option C: Do not configure (Note: diff noise remains)

## Source
- Origin: 2026-12-02 review-load review
- Agreed date: 2026-12-02
