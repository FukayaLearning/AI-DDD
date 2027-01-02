# Proposal

Issue: ISS-0008-CHORE

## Why

Review feedback left only in chat or GitHub PR comments can be edited or deleted and cannot be audited from the repository. Under multi-agent concurrent reviews, appending into one shared file also triggers merge conflicts. We need durable, conflict-free per-finding files, per-perspective progress tracking, post-review consolidation into `RV-<change>-NNN` records, and mechanical closing verification.

## What Changes

- Create `src/reviews.js` supporting both `scope: "change"` (`openspec/changes/<change>/evidence/reviews/`) and `scope: "persistent"` (`docs/reviews/<change>/`):
  - 1-finding-1-file at `findings/<comment-id>.md` keyed by comment ID (matching GitHub PR review comment ID when connected).
  - Per-perspective progress at `perspectives/<perspective>.json`.
  - Post-review consolidation into grouped `RV-<change>-NNN` records in `feedback.md` (front-matter + table) and `consolidation.json` emitting `deleteGithubCommentIds`.
  - `updateFindingResolution` and `checkReviews` verifying perspective completion, consolidation, closed status, and Git commit existence of `addressed_by` (skipping cleanly when no review-feedback artifacts exist, including `guide.md`-only directories).
- Wire `ai-ddd review <finding|perspective|consolidate|resolve|check>` (and `review --check`) in `src/cli.js` and invoke `checkReviews` inside `src/verifier.js` for both `docs` and `ddd` profiles.
- Add `tests/reviews.test.mjs` registered in `tests/run-all.mjs` and capture verification evidence (with milestone full `npm test -- --require-all` and `npm run verify:examples`).

## Capabilities

### New Capabilities

- `review-feedback`: Conflict-free per-finding review storage, per-perspective progress tracking, `RV-<change>-NNN` consolidation with `deleteGithubCommentIds`, resolution updates, and mechanical commit verification.

### Modified Capabilities

- `cli-installer`: Register `ai-ddd review` subcommands and verifier integration for `checkReviews`.

## Impact

- New module: `src/reviews.js`, `tests/reviews.test.mjs`.
- Modified modules: `src/cli.js`, `src/verifier.js`, `tests/run-all.mjs`.
- Non-breaking: repositories without review-feedback directories skip cleanly.
