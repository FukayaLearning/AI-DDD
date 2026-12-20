# Tasks

## 1. Implementation
- [x] 1.1 Create `src/leakage.js` with `DEFAULT_LEAKAGE_RULES`, `findSpecFiles`, and `checkSpecLeakage`.
- [x] 1.2 Integrate `checkSpecLeakage` into `verifyProject` in `src/verifier.js`.
- [x] 1.3 Add unit tests in `tests/leakage.test.mjs` and include it in `tests/run-all.mjs`.
- [x] 1.4 [verify] Run `node tests/leakage.test.mjs` and `npm run verify:examples`, recording evidence under `evidence/1.4/`.

## 2. Final Verification
- [ ] 2.1 [verify] Add `i18n/ja/` translations, mark `ISS-0021-FEATURE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.
