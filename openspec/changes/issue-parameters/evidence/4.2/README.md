# Evidence: Task 4.2

- Task: 4.2 [verify] Verify that the regenerated roadmap is consistent with the issue files.
- Commit: 8b76850
- Files:
  - `docs/roadmap.md`
  - `docs/roadmap.ja.md`
  - `docs/issues/ISS-0027-CHORE.md`
  - `docs/issues/ISS-0022-FEATURE.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - The roadmap includes the new `ISS-0027-CHORE` and the updated `ISS-0022-FEATURE` title.
  - Roadmap freshness and issue/front-matter checks pass.
  - The active proposal `issue-parameters` has a matching `Issue:` line.
