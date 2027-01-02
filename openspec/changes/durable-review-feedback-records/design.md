# Design

## Approach

Implement ISS-0008-CHORE preserving `ISS-0008#4` Option D in full:

1. **`src/reviews.js`**:
   - Constants: `VALID_REVIEW_STATUSES = ["open", "in_progress", "closed"]`, `VALID_PERSPECTIVE_STATUSES = ["pending", "in_progress", "completed"]`, `VALID_REVIEW_SCOPES = ["change", "persistent"]`.
   - `getReviewDir(targetDir, change, scope)`: maps `"change"` -> `openspec/changes/<change>/evidence/reviews`, `"persistent"` -> `docs/reviews/<change>`, validating `change` and `commentId`/`perspective` against path traversal.
   - `recordReviewFinding(...)`: writes `findings/<commentId>.md` using YAML front-matter + body text.
   - `setPerspectiveProgress(...)`: writes `perspectives/<perspective>.json`.
   - `consolidateReviewFindings(...)`: checks all `perspectives/*.json` are `completed` (unless `force`), groups `findings/*.md` by `groupKey || perspective || commentId`, creates `RV-<change>-NNN` records, writes `feedback.md` (front-matter + markdown table `ID | Source | Reviewer | Content | Status | Addressed By | Closed By`) and `consolidation.json` (`{ change, scope, consolidatedAt, records, deleteGithubCommentIds }`).
   - `updateFindingResolution(...)`: updates the matching `RV-` record in `consolidation.json` and regenerates `feedback.md`.
   - `checkReviews({ targetDir, change })`: inspects `docs/reviews/*` and active `openspec/changes/*/evidence/reviews`. Skips directories with none of `findings/`, `perspectives/`, `consolidation.json`, `feedback.md` so `guide.md`-only directories (ISS-0018) never false-fail. Verifies Git commit existence via `git cat-file -e <sha>^{commit}` only when inside a Git repository.
2. **`src/cli.js`**:
   - Wire `ai-ddd review <finding|perspective|consolidate|resolve|check>` and `review --check`.
3. **`src/verifier.js`**:
   - Call `checkReviews({ targetDir: absTarget })` in both `docs` and `ddd` profiles.
