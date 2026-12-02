# Evidence: Task 6.3

- Task: 6.3 [verify] Verify that the issue files, generated roadmap, and proposal `Issue:` line are consistent.
- Commit: PENDING
- Files:
  - `docs/issues/ISS-0005-CHORE.md`
  - `docs/roadmap.md`
  - `docs/roadmap.ja.md`
  - `openspec/changes/project-glossary/proposal.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `ISS-0005-CHORE` is `status: proposed` with `change: project-glossary`.
  - The generated roadmap includes the proposed issue with the change name.
  - The proposal declares `Issue: ISS-0005-CHORE` immediately after `# Proposal`.
  - Roadmap freshness and issue/proposal consistency pass.
