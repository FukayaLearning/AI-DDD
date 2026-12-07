# Evidence: Task 3.2

- Task: 3.2 [verify] Review the agent rules and README for consistent parameter wording.
- Commit: 814f5dc
- Files:
  - `AGENTS.md`
  - `CLAUDE.md`
  - `README.md`
- Command: `diff AGENTS.md CLAUDE.md`, `grep -n '未決' AGENTS.md CLAUDE.md README.md`
- Result: PASS (see `review.md`)
- Viewpoints:
  - `AGENTS.md` and `CLAUDE.md` remain identical and instruct agents to keep issue parameters open with numbered options and recommendations.
  - The README describes the workflow as using the parameter format.
  - No legacy term remains in these documents.
