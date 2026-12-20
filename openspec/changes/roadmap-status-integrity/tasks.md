# Tasks

## 1. Implementation
- [x] 1.1 Add `findUndecidedParameters` and `classifyChangeLocation` checks to `checkRoadmap` in `src/roadmap.js`.
- [x] 1.2 Add unit tests for undecided parameters, archived proposed/review changes, unarchived done changes, and empty-change done issues in `tests/roadmap.test.mjs`.
- [x] 1.3 Migrate existing `docs/issues/` statuses manually (`hold` for open-parameter issues, synced `[x]` for decided ones), re-stamp `.ja.md` siblings, and regenerate roadmap.
- [ ] 1.4 [verify] Run `node tests/roadmap.test.mjs` and record evidence under `evidence/1.4/`.

## 2. Sync and Final Verification
- [ ] 2.1 [verify] Sync `issue-roadmap` delta spec, add `i18n/ja/` translations, mark `ISS-0022-FEATURE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.
