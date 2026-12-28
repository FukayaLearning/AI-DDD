# Tasks

## 1. Implementation
- [x] 1.1 Add `findUndecidedParameters` and `classifyChangeLocation` checks to `checkRoadmap` in `src/roadmap.js`.
- [x] 1.2 Add unit tests for undecided parameters, archived proposed/review changes, unarchived done changes, and empty-change done issues in `tests/roadmap.test.mjs`.
- [x] 1.3 Migrate existing `docs/issues/` statuses manually (`hold` for open-parameter issues, synced `[x]` for decided ones), re-stamp `.ja.md` siblings, and regenerate roadmap.
- [x] 1.4 [verify] Run `node tests/roadmap.test.mjs` and record evidence under `evidence/1.4/`.

## 2. Sync and Final Verification
- [x] 2.1 [verify] Sync `issue-roadmap` delta spec, add `i18n/ja/` translations, mark `ISS-0022-FEATURE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.

## 3. Japanese spec RFC 2119 phrasing cleanup
- [x] 3.1 Rewrite awkward inline `MUST` / `SHALL` / `MAY` / `SHOULD` phrasing into natural Japanese ending with parenthesized tags in `change-evidence`, `cli-installer`, `ddd-schema`, `issue-roadmap`, `localization`, and `post-merge-close` `spec.ja.md` files.
- [x] 3.2 Rewrite awkward inline `MUST` / `SHALL` / `MAY` / `SHOULD` phrasing into natural Japanese ending with parenthesized tags in `pre-review-sync`, `project-glossary`, `reference-examples`, `source-structure`, `test-specification`, and `traceability` `spec.ja.md` files.
- [x] 3.3 [verify] Check that no non-parenthesized inline `MUST` / `SHALL` / `MAY` / `SHOULD` tokens remain in `openspec/specs/*/spec.ja.md`, run `ai-ddd roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/3.3/`.
