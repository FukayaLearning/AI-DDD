---
id: ISS-0008-CHORE
status: ready
category: QUAL
agreed: 2026-11-30
change:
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

* [ ] 1. Recording location: Under `evidence/` in the change directory, or persistent documents like `docs/reviews/`
  * [ ] Option A: Place under `evidence/` in the change directory (Note: Post-archive PR feedback cannot be placed in the change directory and lacks persistence)
  * [ ] Option B: Place in `docs/reviews/` (Note: Separated from in-change self-verification)
  * [ ] Option C: Both (`evidence/` during the change, `docs/reviews/` for post-archive PRs) (Recommended: Separates roles and preserves both in-change and persistent records)
* [ ] 2. Recording format (feedback ID, reviewer, source chat, content, addressing commit, closing PR)
  * [ ] Option A: Free-form prose (Note: Cannot be checked mechanically and hard to track)
  * [ ] Option B: Front-matter + table (`RV-<change>-NNN`, source, reviewer, content, status, addressed_by, closed_by) (Recommended: Trackable, with status/commit/PR mechanically verifiable)
  * [ ] Option C: GitHub comments only (Note: Can be edited or deleted, so not durable evidence)
* [ ] 3. How to mechanically verify closing of feedback
  * [ ] Option A: Check for remaining open items (Note: Cannot verify commit existence or substantiate claims that feedback was addressed)
  * [ ] Option B: Check remaining open items and existence of the `addressed_by` commit (Recommended: Verifies resolutions within what is reproducible inside the repository)
  * [ ] Option C: Verify PR merge via GitHub API as well (Note: API-dependent and less reproducible; treat as supplementary)
* [ ] 4. Timing for writing interactive chat feedback out to files during the conversation
  * [ ] Option A: Append immediately upon receiving feedback (Recommended: Prevents omissions and attaches evidence to the fix commit)
  * [ ] Option B: Batch append at the end of the conversation (Note: Feedback may be lost or separated from the fix commit)
  * [ ] Option C: Human appends manually (Note: Recording omissions may occur)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/8
- Agreed date: 2026-11-30
