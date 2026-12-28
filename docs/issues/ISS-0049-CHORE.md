---
id: ISS-0049-CHORE
status: review
category: DOC
agreed: 2026-12-28
change: backfill-missing-specs
source: https://github.com/FukayaLearning/AI-DDD/issues/49
title: "Backfill and sync missing specs for merged archives (PR #40, #42, #43)"
title_ja: "直近マージ済みアーカイブ（PR #40/#42/#43）の欠落仕様を補完・同期する"
---

# ISS-0049-CHORE: Backfill and sync missing specs for merged archives (PR #40, #42, #43)

## Request

Audit recent merges into `master` for missing `openspec-sync-specs` updates, author the missing OpenSpec delta specs for merged changes that omitted `specs/`, and synchronize them into `openspec/specs/` via `openspec-sync-specs`.

## Problem

- Auditing PR #1 through PR #48 and all 22 directories under `openspec/changes/archive/` showed that all 14 archived changes containing `specs/` were already synced into `openspec/specs/` (including PR #35, #38, and #41 after `post-merge-close.yml` was introduced).
- Five archived documentation/license changes explicitly declared `skip_specs: true`.
- However, 3 recently merged changes were proposed and archived without any `specs/` delta files and without `skip_specs: true`, leaving `openspec/specs/` out of sync with merged repository behavior:
  - PR #40 / #45 (`2026-12-26-reduce-generated-diff-noise`, `ISS-0023-CHORE`): root `.gitattributes` `linguist-generated=true` rules for deterministic generated artifacts (excluding hand translations) and `.github/pull_request_template.md`.
  - PR #42 / #47 (`2026-12-27-spec-leakage-check`, `ISS-0021-FEATURE`): `src/leakage.js` implementation-leakage checks, `--base` / incremental scoping, English-base-only `spec.md` filtering, `specLeakage` config validation, and `verifyProject` integration.
  - PR #43 / #48 (`2026-12-28-toolchain-doctor`, `ISS-0024-CHORE`): `ai-ddd doctor` CLI subcommand, `distribution` persistence and `openspec/config.yaml` fallback, Playwright Chromium probing, and `--require-all` enforcement in `tests/run-all.mjs` and `.github/workflows/pr-check.yml`.

## Expected State

- A single new OpenSpec change (`backfill-missing-specs`) authors delta specs covering all 3 merged changes across `cli-installer`, `pre-review-sync`, `spec-leakage` (new), and `toolchain-doctor` (new).
- `openspec-sync-specs` merges those delta specs into `openspec/specs/`, validated with `openspec validate --specs`.
- All updated/new main specs and active change artifacts include freshly stamped Japanese translations (`spec.ja.md` and `i18n/ja/`).
- Existing archived changes and application source code (`src/*`, `tests/*`, `.github/*`, `examples/*`) remain untouched.

## Parameters

* [x] 1. Workflow for backfilling missing specs: Option A (Single new GitHub Issue, pre-issue, and OpenSpec change authoring delta specs and syncing via `openspec-sync-specs`)
  * [x] Option A: Single new GitHub Issue, pre-issue, and OpenSpec change authoring delta specs and syncing via `openspec-sync-specs` (Recommended: keeps traceability intact and runs the official sync workflow once)
  * [ ] Option B: Three separate GitHub Issues and OpenSpec changes, one per PR (#40, #42, #43) (Note: creates three separate PR/archive cycles)
  * [ ] Option C: Direct edit to `openspec/specs/` without OpenSpec (Note: bypasses the repository's default OpenSpec workflow)
* [x] 2. Scope of spec-less archived changes to backfill: Option A (All 3: PR #40 `reduce-generated-diff-noise`, PR #42 `spec-leakage-check`, PR #43 `toolchain-doctor`)
  * [x] Option A: All 3 (`reduce-generated-diff-noise`, `spec-leakage-check`, `toolchain-doctor`) (Recommended: closes every spec gap found in the audit)
  * [ ] Option B: Only the 2 CLI/verification changes (`spec-leakage-check`, `toolchain-doctor`) (Note: leaves PR #40 behavior undocumented in main specs)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/49
- Related: #21, #23, #24, #40, #42, #43, #45, #47, #48
- Agreed date: 2026-12-28
