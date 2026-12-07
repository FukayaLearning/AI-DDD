# Evidence: Task 3.3

- Task: 3.3 [verify] Verify that the regenerated roadmap is consistent with the issue files.
- Commit: PENDING
- Files:
  - `docs/issues/ISS-0006-CHORE.md`
  - `docs/roadmap.md`
  - `docs/roadmap.ja.md`
  - `openspec/changes/document-concept/proposal.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `ISS-0006-CHORE` is `status: proposed` with `change: document-concept`.
  - The roadmap includes the proposed issue with the change name.
  - The proposal declares `Issue: ISS-0006-CHORE` immediately after `# Proposal`.
  - Roadmap freshness and issue/proposal consistency pass.
