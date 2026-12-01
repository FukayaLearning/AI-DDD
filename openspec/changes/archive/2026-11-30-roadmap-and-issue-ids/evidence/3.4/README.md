# Evidence: task 3.4

- Task: 3.4 [verify] Review documentation consistency for the issue roadmap conventions.
- Commit: 8418072
- Files:
  - `README.md`
  - `AGENTS.md`
  - `CLAUDE.md`
  - `openspec/changes/roadmap-and-issue-ids/proposal.md`
- Command: `grep -n "ai-ddd roadmap\|Issue roadmap\|docs/issues/" README.md`, `grep -n "Issue Roadmap\|ISS-<NNNN>\|docs/issues/\|docs/roadmap.md\|Issue: ISS" AGENTS.md CLAUDE.md`, `grep -n "^Issue:" openspec/changes/roadmap-and-issue-ids/proposal.md`, `diff AGENTS.md CLAUDE.md`, `node bin/ai-ddd.js roadmap --check --target .`
- Result: PASS (see `review.md`)
