# Tasks

## 1. Implementation
- [x] 1.1 Create `src/pr-scope.js` with `extractChangesFromPaths`, `parseNumstat`, `evaluatePrScope`, and `analyzePrScope`.
- [x] 1.2 Add `ai-ddd pr-scope` subcommand to `src/cli.js`.
- [x] 1.3 Add unit tests in `tests/pr-scope.test.mjs` and wire them into `tests/run-all.mjs`.
- [x] 1.4 [verify] Run `node tests/pr-scope.test.mjs` and `node bin/ai-ddd.js pr-scope --base origin/master`, recording evidence under `evidence/1.4/`.

## 2. Final Verification
- [x] 2.1 [verify] Add `i18n/ja/` translations, mark `ISS-0025-FEATURE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.

## 3. PR #44 Review Fixes
- [x] 3.1 Fix `git diff --numstat -z` rename/non-ASCII parsing, single-change archive normalization, and threshold validation in `src/pr-scope.js` and `src/cli.js`.
- [x] 3.2 Add PR body exception-reason parsing (`extractExceptionReasonFromPrBody`, `--pr-body-file`) and wire `ai-ddd pr-scope` with `review:exception` label + PR body check into `.github/workflows/pr-check.yml`.
- [x] 3.3 Expand `tests/pr-scope.test.mjs` with temporary Git repo `analyzePrScope()` tests (renames, archive move, non-ASCII paths), threshold validation tests, PR body exception-reason parsing tests, and CLI tests.
- [x] 3.4 Document `1 PR = 1 change`, `ai-ddd pr-scope`, and the `review:exception` procedure in `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `.github/pull_request_template.md`, `README.md`, and `README.ja.md`.
- [x] 3.5 [verify] Run unit tests, `ai-ddd pr-scope --base origin/master`, `roadmap --check --base origin/master`, `glossary --check`, `verify`, `evidence --check`, and `npm run verify:examples`, recording evidence under `evidence/3.5/`.

## 4. Spec Delta & Sync
- [ ] 4.1 Create delta specs under `openspec/changes/pr-scope-check/specs/{pr-scope-check,pre-review-sync}/spec.md` and their `i18n/ja/` translations.
- [ ] 4.2 Sync delta specs into `openspec/specs/{pr-scope-check,pre-review-sync}/spec.md` (and `spec.ja.md`) via `openspec-sync-specs`.
- [ ] 4.3 [verify] Validate delta and main specs with `openspec validate` and run `ai-ddd verify`, `ai-ddd pr-scope --base origin/master`, `ai-ddd roadmap --check --base origin/master`, `ai-ddd glossary --check`, and `ai-ddd evidence --check`, recording evidence under `evidence/4.3/`.
