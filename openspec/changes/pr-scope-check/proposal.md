# Proposal
Issue: ISS-0025-FEATURE

## Why
"1 PR = 1 change" is repository policy, but CI does not mechanically detect PRs touching multiple OpenSpec changes or exceeding review-load thresholds (files / lines).

## What Changes
- Add `src/pr-scope.js` implementing `analyzePrScope({ targetDir, base, maxFiles = 50, maxLines = 2000, allowMultiple = false, exceptionReason = "" })` using local `git diff --numstat -z` (ISS-0025-FEATURE#3 Option A), with NUL-delimited rename/non-ASCII path handling, single-change archive normalization, strict threshold validation (`validateThreshold`), and PR body exception-reason parsing (`extractExceptionReasonFromPrBody`).
- Fail when 2 or more distinct active/archived OpenSpec changes are modified unless `allowMultiple` (`review:exception` label) and a non-empty, non-placeholder reason are provided (ISS-0025-FEATURE#2 Option B).
- Warn when changed file count exceeds `50` or total added/deleted lines exceed `2000` (ISS-0025-FEATURE#1 Option A).
- Expose `ai-ddd pr-scope [--target <dir>] [--base <ref>] [--max-files <n>] [--max-lines <n>] [--allow-multiple] [--exception-reason <text>] [--pr-body-file <file>] [--json]` in `src/cli.js`.
- Run `ai-ddd pr-scope` in `.github/workflows/pr-check.yml` on pull requests (`opened`, `synchronize`, `reopened`, `labeled`, `unlabeled`, `edited`) with `review:exception` label and PR body exception-reason integration.
- Document `1 PR = 1 change`, `ai-ddd pr-scope`, thresholds (`50 files / 2000 lines`), and the `review:exception` + PR body exception procedure in `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `.github/pull_request_template.md`, `README.md`, and `README.ja.md`.
- Add unit, temporary Git repo, and CLI tests in `tests/pr-scope.test.mjs` and wire them into `tests/run-all.mjs`.

## Impact
- `openspec/specs/pr-scope-check/spec.md`, `openspec/specs/pr-scope-check/spec.ja.md` (new)
- `openspec/specs/pre-review-sync/spec.md`, `openspec/specs/pre-review-sync/spec.ja.md`
- `src/pr-scope.js` (new)
- `src/cli.js`
- `.github/workflows/pr-check.yml`
- `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `.github/pull_request_template.md`, `README.md`, `README.ja.md`
- `tests/pr-scope.test.mjs` (new), `tests/run-all.mjs`
- `docs/issues/ISS-0025-FEATURE.md`, `docs/issues/ISS-0025-FEATURE.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- Decided parameters:
  - ISS-0025-FEATURE#1: Option A (50 files / 2000 lines)
  - ISS-0025-FEATURE#2: Option B (reason in PR body + `review:exception` label)
  - ISS-0025-FEATURE#3: Option A (local `git diff`)
