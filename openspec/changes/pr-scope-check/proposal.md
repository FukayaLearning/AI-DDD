# Proposal
Issue: ISS-0025-FEATURE

## Why
"1 PR = 1 change" is repository policy, but CI does not mechanically detect PRs touching multiple OpenSpec changes or exceeding review-load thresholds (files / lines).

## What Changes
- Add `src/pr-scope.js` implementing `analyzePrScope({ targetDir, base, maxFiles = 50, maxLines = 2000, allowMultiple = false, exceptionReason = "" })` using local `git diff` (ISS-0025-FEATURE#3 Option A).
- Fail when 2 or more distinct active/archived OpenSpec changes are modified unless `allowMultiple` (`review:exception` label) and a non-empty reason are provided (ISS-0025-FEATURE#2 Option B).
- Warn when changed file count exceeds `50` or total added/deleted lines exceed `2000` (ISS-0025-FEATURE#1 Option A).
- Expose `ai-ddd pr-scope [--target <dir>] [--base <ref>] [--max-files <n>] [--max-lines <n>] [--allow-multiple] [--json]` in `src/cli.js`.
- Add unit tests in `tests/pr-scope.test.mjs` and wire them into `tests/run-all.mjs`.

## Impact
- `src/pr-scope.js` (new)
- `src/cli.js`
- `tests/pr-scope.test.mjs` (new), `tests/run-all.mjs`
- `docs/issues/ISS-0025-FEATURE.md`, `docs/issues/ISS-0025-FEATURE.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- Decided parameters:
  - ISS-0025-FEATURE#1: Option A (50 files / 2000 lines)
  - ISS-0025-FEATURE#2: Option B (reason in PR body + `review:exception` label)
  - ISS-0025-FEATURE#3: Option A (local `git diff`)
