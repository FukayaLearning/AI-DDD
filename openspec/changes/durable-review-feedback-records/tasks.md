# Tasks

## Implementation

- [x] 1.1 Create `src/reviews.js` implementing Option D per-finding files, per-perspective progress, `RV-<change>-NNN` consolidation with `deleteGithubCommentIds`, resolution updates, and `checkReviews`
- [x] 1.2 Wire `ai-ddd review <finding|perspective|consolidate|resolve|check>` in `src/cli.js` and integrate `checkReviews` into `src/verifier.js` (`docs` and `ddd` profiles)

## Verification

- [x] 2.1 Add `tests/reviews.test.mjs` and register it in `tests/run-all.mjs` (both scopes, 1-finding-1-file isolation, perspective gate, consolidation & `deleteGithubCommentIds`, resolve, `checkReviews` with real git commits, `guide.md`-only skip, CLI, verifier integration)
- [ ] 2.2 [verify] Capture verification evidence under `evidence/2.2/` and run milestone full `npm test -- --require-all` + `npm run verify:examples`
