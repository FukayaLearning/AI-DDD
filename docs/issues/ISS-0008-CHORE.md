---
id: ISS-0008-CHORE
status: proposed
category: QUAL
agreed: 2026-11-30
change: durable-review-feedback-records
source: https://github.com/FukayaLearning/AI-DDD/issues/8
title: Record review feedback and agreement evidence in repository files
title_ja: レビュー指摘と合意の証跡をリポジトリ内ファイルに記録する
---

# ISS-0008-CHORE: Record review feedback and agreement evidence in repository files

## Request

We want the facts of human review, feedback, and agreement to be reproducible from the repository. We want to stop leaving them only in chat history or GitHub comments.

## Issue

- Both PR #3 and PR #4 have 0 reviews and 0 review comments, so feedback is not preserved on GitHub.
- Feedback is given directly in chat, leaving no trace in the pull request or code.
- GitHub Issues, pull request comments, and chats can be edited or deleted, so relying on them does not work as durable evidence.
- Regardless of commit method, `committer` becomes `web-flow` (the GitHub bot). Tracking who performed the action requires inspecting `author`.

## Expected State

- Record review feedback and resolution results in files and commit them.
- Track feedback status (open / in progress / closed) in the files. Rework does not undo prior work; it moves forward via follow-up changes and fix pull requests to close the item.
- Enable mechanical checking of remaining unclosed feedback items (in the lineage of `ai-ddd verify`).

## Related Adopted Policies

- The agreement gate is a single point: merging into the base branch. No mechanical approval gates are placed at intermediate proposal / specs stages.
- Intermediate artifacts before unit testing are not review targets. Review targets artifacts created from verified working implementations.

## Parameters

* [x] 1. Recording location: Option C (both: `evidence/` during the change, `docs/reviews/` for post-archive PRs)
  * [ ] Option A: Place under `evidence/` in the change directory (Note: Post-archive PR feedback cannot be placed in the change directory and lacks persistence)
  * [ ] Option B: Place in `docs/reviews/` (Note: Separated from in-change self-verification)
  * [x] Option C: Both (`evidence/` during the change, `docs/reviews/` for post-archive PRs) (Recommended: Separates roles and preserves both in-change and persistent records)
* [x] 2. Recording format (feedback ID, reviewer, source chat, content, addressing commit, closing PR): Option B (front-matter + table `RV-<change>-NNN`)
  * [ ] Option A: Free-form prose (Note: Cannot be checked mechanically and hard to track)
  * [x] Option B: Front-matter + table (`RV-<change>-NNN`, source, reviewer, content, status, addressed_by, closed_by) (Recommended: Trackable, with status/commit/PR mechanically verifiable)
  * [ ] Option C: GitHub comments only (Note: Can be edited or deleted, so not durable evidence)
* [x] 3. How to mechanically verify closing of feedback: Option B (check remaining open items and existence of `addressed_by` commit)
  * [ ] Option A: Check for remaining open items (Note: Cannot verify commit existence or substantiate claims that feedback was addressed)
  * [x] Option B: Check remaining open items and existence of the `addressed_by` commit (Recommended: Verifies resolutions within what is reproducible inside the repository)
  * [ ] Option C: Verify PR merge via GitHub API as well (Note: API-dependent and less reproducible; treat as supplementary)
* [x] 4. Timing and storage for writing review feedback out to files: Option D (per-finding 1-file with comment ID, per-perspective progress tracking, and post-review consolidation)
  * [ ] Option A: Append immediately upon receiving feedback (Recommended: Prevents omissions and attaches evidence to the fix commit)
  * [ ] Option B: Batch append at the end of the conversation (Note: Feedback may be lost or separated from the fix commit)
  * [ ] Option C: Human appends manually (Note: Recording omissions may occur)
  * [x] Option D: Because multiple agents may review concurrently, store each finding as its own file keyed by a comment ID (matching the GitHub PR review comment ID when connected) and track per-perspective review progress in a dedicated file/directory to avoid merge conflicts. Once all perspectives complete, consolidate related findings into a single grouped finding so related fixes can be applied together (and delete the original individual GitHub PR review comments after consolidation).

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/8
- Agreed date: 2026-11-30
