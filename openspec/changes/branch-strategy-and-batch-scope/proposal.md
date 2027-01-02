# Proposal
Issue: ISS-0057-FEATURE

## Why

Multi-change EPIC and release batch branches cannot pass strict `1 PR = 1 change` enforcement, `chore/close-issue-*` follow-up PRs archiving multiple batch changes are blocked by `pr-scope`, and post-merge closure currently auto-merges regardless of review mode. Defining GitFlow branch roles (`develop` -> `release` -> base branch), explicit auditable batch exemptions, mode-aware follow-up merges, and per-feature `openspec sync` timing enables safe HOTL/HOOTL loops without weakening normal single-change PR checks.

## What Changes

- Extend `git` config in `src/config.js` and root `ai-ddd.config.json` with `branchStrategy` (`"gitflow"`), `integrationBranch` (`"develop"`), `batchBranchPatterns` (`["epic/*", "release/*"]`), `finalReviewUnit` (`"release"`), `postMergeFollowupMerge` (`{ HITL: "human", HOTL: "human", HOOTL: "auto" }`), and `hootlMergePolicy` (`{ enabled: false, requireStrictCi: true, auditLogPath: "docs/loops/audit.jsonl" }`).
- Extend `src/pr-scope.js` and `src/cli.js` with `matchesBranchPattern`, `extractBatchMetadataFromPrBody`, `--head <branch>`, and `--batch-label`. Allow multiple changes on batch branches only when both the allowlist pattern AND an explicit batch label or `Mode: HOTL|HOOTL` + `Review-Unit:` PR marker are present (emitting `[Batch Branch Scope]` and informational `[Batch PR Size Summary]`). Allow audited `chore/close-issue-*` PRs when all changes are under `archive/`.
- Extend `src/post-merge.js` with `detectReviewMode` and mode-aware `reviewMode` / `followupMergePolicy` outputs, update `.github/workflows/post-merge-close.yml` to auto-merge only when `followupMergePolicy == "auto"` (leaving HITL/HOTL follow-up PRs for human merge) and propagate `Mode:`/`Review-Unit:`, and update `.github/workflows/pr-check.yml` to pass `--head` and `--batch-label`.
- Update `docs/git-policy.md` (+ `.ja.md`) and `skills/loop-hotl/SKILL.md` / `skills/loop-hootl/SKILL.md` (synced to root + 4 examples) with GitFlow (`develop` -> `release`), per-feature `openspec sync`, and HOOTL merge authority policy.
- Decided parameters from `ISS-0057-FEATURE`:
  - #1 (Option B): GitFlow-style — `develop` is the source for `release` branches, and `release` is the final human review unit.
  - #2 (Option A): Batch exemption requires config allowlist pattern AND explicit PR batch marker/label.
  - #3 (Option A): `release` is the final human review unit; `epic/*` is internal integration.
  - #4 (Option A): HOOTL base-branch merge authority uses explicit automation policy/bypass with strict automated gates and audit log (single source of truth referenced by `ISS-0059`).
  - #5 (Option A): Mode-aware post-merge follow-up PRs (human merge for HITL/HOTL, auto merge for HOOTL).
  - #6 (Option A): Allow audited `chore/close-issue-*` multi-archive PRs and report batch size as informational summary.
  - #7 (Option A): Run `openspec sync` per feature before merging into EPIC/release.

## Capabilities

### New Capabilities

*(None.)*

### Modified Capabilities

- `pr-scope-check`: Adds allowlist + explicit marker/label batch branch exemption, informational batch size summary, and `chore/close-issue-*` multi-archive follow-up exemption.
- `post-merge-close`: Adds review mode detection, mode-aware follow-up merge policy, and metadata propagation in `post-merge-close.yml`.
- `loop-engineering`: Documents GitFlow (`develop` -> `release`) branch strategy, per-feature `openspec sync`, and `ISS-0057#4` HOOTL merge authority policy.

## Impact

- Modified: `src/config.js`, `src/pr-scope.js`, `src/post-merge.js`, `src/cli.js`, `ai-ddd.config.json`, `.github/workflows/pr-check.yml`, `.github/workflows/post-merge-close.yml`, `docs/git-policy.md`, `docs/git-policy.ja.md`, `skills/loop-hotl/SKILL.md`, `skills/loop-hootl/SKILL.md` (+ root & 4 examples synced), `tests/pr-scope.test.mjs`, `tests/post-merge.test.mjs`.
