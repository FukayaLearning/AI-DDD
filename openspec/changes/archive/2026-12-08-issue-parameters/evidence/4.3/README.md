# Evidence: Task 4.3

- Task: 4.3 [verify] Confirm that GitHub Issue #27 title and body match the `ISS-0027-CHORE` pre-issue.
- Commit: 19a9ba2
- Files:
  - `docs/issues/ISS-0027-CHORE.md`
  - GitHub Issue #27
- Command: `gh issue view 27 --json title,body`
- Result: PASS (see `review.md`)
- Viewpoints:
  - The GitHub title follows `ISS-0027-CHORE: <title_ja>`.
  - The GitHub body matches the pre-issue body after front-matter, including the decided parameter.
