# Tasks

## 1. Implementation
- [x] 1.1 Create `src/pr-scope.js` with `extractChangesFromPaths`, `parseNumstat`, `evaluatePrScope`, and `analyzePrScope`.
- [x] 1.2 Add `ai-ddd pr-scope` subcommand to `src/cli.js`.
- [ ] 1.3 Add unit tests in `tests/pr-scope.test.mjs` and wire them into `tests/run-all.mjs`.
- [ ] 1.4 [verify] Run `node tests/pr-scope.test.mjs` and `node bin/ai-ddd.js pr-scope --base origin/master`, recording evidence under `evidence/1.4/`.

## 2. Final Verification
- [ ] 2.1 [verify] Add `i18n/ja/` translations, mark `ISS-0025-FEATURE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.
