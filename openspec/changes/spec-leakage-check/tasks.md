# Tasks

## 1. Implementation
- [x] 1.1 Create `src/leakage.js` with `DEFAULT_LEAKAGE_RULES`, `findSpecFiles`, and `checkSpecLeakage`.
- [x] 1.2 Integrate `checkSpecLeakage` into `verifyProject` in `src/verifier.js`.
- [x] 1.3 Add unit tests in `tests/leakage.test.mjs` and include it in `tests/run-all.mjs`.
- [x] 1.4 [verify] Run `node tests/leakage.test.mjs` and `npm run verify:examples`, recording evidence under `evidence/1.4/`.

## 2. Final Verification
- [x] 2.1 [verify] Add `i18n/ja/` translations, mark `ISS-0021-FEATURE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.

## 3. PR #42 Review Fixes
- [x] 3.1 Parse and validate `specLeakage` (`enabled`, `allowlist`, `denylist`) in `loadProjectConfig()` in `src/config.js`.
- [x] 3.2 Add default `internal-class` CamelCase rule, deduplicate overlapping rule matches, and scope `checkSpecLeakage()` / `findSpecFiles()` incrementally to changed spec files (and active change delta specs when no explicit `changedFiles` / `base` is given) in `src/leakage.js`, `src/verifier.js`, and `src/cli.js`.
- [x] 3.3 Update `tests/leakage.test.mjs` and add config/verifier tests for `specLeakage`, then verify with `node tests/leakage.test.mjs`, `node tests/roadmap.test.mjs`, and `npm run verify:examples`.
- [x] 3.4 Allow directly placed `openspec/changes/<change>/specs/spec.md` in `isEnglishSpecPath()` in `src/leakage.js` and add a regression test in `tests/leakage.test.mjs`.
