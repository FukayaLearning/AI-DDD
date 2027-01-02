# review-feedback Specification

## Purpose

Store multi-agent and human review feedback durably inside the repository using conflict-free per-finding files and per-perspective progress records, consolidate findings into `RV-<change>-NNN` entries with GitHub cleanup manifests, and verify closed status and addressing commits mechanically.

## ADDED Requirements

### Requirement: Dual storage scopes and conflict-free per-finding files
`src/reviews.js` SHALL support `scope: "change"` (`openspec/changes/<change>/evidence/reviews/`) and `scope: "persistent"` (`docs/reviews/<change>/`). `recordReviewFinding` MUST write each finding as its own file `findings/<comment-id>.md` with front-matter (`comment_id`, `github_comment_id`, `perspective`, `group_key`, `reviewer`, `source`, `status`, `created_at`) and reject unsafe comment IDs that escape `findings/`.

#### Scenario: Concurrent findings isolate into separate files
- **GIVEN** two reviewers recording findings with comment IDs `101` and `102`
- **WHEN** `recordReviewFinding` runs for both in either `change` or `persistent` scope
- **THEN** separate files `findings/101.md` and `findings/102.md` are created without overwriting each other

### Requirement: Per-perspective progress and grouped RV consolidation
`setPerspectiveProgress` SHALL write `perspectives/<perspective>.json` (`pending` | `in_progress` | `completed`). `consolidateReviewFindings` MUST refuse to consolidate while any perspective is incomplete unless `force: true`, group findings by `groupKey` / `perspective` into sequential `RV-<change>-NNN` records, write `feedback.md` and `consolidation.json`, and emit `deleteGithubCommentIds` for linked GitHub comments.

#### Scenario: Consolidation waits for perspectives and emits cleanup manifest
- **GIVEN** perspectives `security` (completed) and `spec` (in_progress), plus findings with `githubCommentId` values
- **WHEN** `consolidateReviewFindings` runs before and after marking `spec` completed
- **THEN** the first call fails cleanly, and the second writes `feedback.md` and `consolidation.json` with `RV-<change>-001` and `deleteGithubCommentIds`

### Requirement: Resolution updates and mechanical checkReviews verification
`updateFindingResolution` SHALL update an `RV-<change>-NNN` record's `status` (`open` | `in_progress` | `closed`), `addressed_by`, and `closed_by` and regenerate `feedback.md`. `checkReviews` SHALL skip directories lacking review-feedback artifacts (such as `guide.md`-only dirs) and fail on incomplete perspectives, unconsolidated findings, unclosed items, or missing/nonexistent `addressed_by` Git commits.

#### Scenario: Check fails on open or bad commit and passes when closed
- **GIVEN** a consolidated review record in a Git repository
- **WHEN** `checkReviews` runs while open, while closed with a nonexistent SHA, and while closed with a valid commit SHA
- **THEN** the first two fail with explicit diagnostics and the third passes
