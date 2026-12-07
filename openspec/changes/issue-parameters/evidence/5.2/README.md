# Evidence: Task 5.2

- Task: 5.2 [verify] Audit remaining legacy-term occurrences and confirm only archive and intentional references remain.
- Commit: PENDING
- Files:
  - repository-wide Markdown files (excluding `node_modules` and `openspec/changes/archive/`)
- Command: `grep -rn '未決' --include='*.md' .`
- Result: PASS (see `review.md`)
- Viewpoints:
  - No legacy term remains in `docs/issue-rules.md`, `AGENTS.md`, `CLAUDE.md`, `README.md`, or the migrated pre-issues.
  - The remaining occurrences are `ISS-0027-CHORE` itself (which describes the rename), the generated roadmap row for that issue, archive history, and this change's own planning/evidence.
  - The audit distinguishes intentional historical/self-referential uses from unintended drift.
