---
id: ISS-0015-FEATURE
status: done
category: TOOL
agreed: 2026-12-01
change: pre-review-sync
source: https://github.com/FukayaLearning/AI-DDD/issues/15
title: Pre-review base sync and generated roadmap check
title_ja: レビュー前に base ブランチを取り込み、生成 roadmap を再生成・検査する仕組み
---

# ISS-0015-FEATURE: Pre-review base sync and generated roadmap check

## Request

Before requesting review, pull in the latest changes from the base branch, resolve conflicts in the generated roadmap, regenerate it, and re-check it. Ensure this mechanically fails rather than relying on one-off manual work.

## Problem

- During the review of PR #14, pulling in the base branch and resolving conflicts in the generated roadmap had to be requested manually.
- Because `docs/roadmap.md` / `docs/roadmap.ja.md` are generated from `docs/issues/`, they can conflict when the base branch is updated.
- There is no CI or automated check, so pre-review synchronization depends on AI or human judgment.

## Expected Outcome

- Add `ai-ddd roadmap --check --base <ref>`.
- Add a GitHub Actions workflow that automatically runs base sync and roadmap regeneration/checking on PRs.
- Mechanically fail PRs with missing synchronization or stale generated artifacts.
- Incorporate the "pull in base before review" step into workflows/skills.

## Parameters

- [x] 1. Base sync: CI fails and a human pulls it in (no automatic merge/push)
- [x] 2. Add `--base` to `roadmap --check`
- [x] 3. Integration point: repository documentation + GitHub Actions CI gate (`ship` is on the harness side)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/15
- Agreed: 2026-12-01
