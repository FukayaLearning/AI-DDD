# Evidence: task 1.3

- Task: 1.3 [verify] Validate `ddd-driven` schema v4 and its five templates with `openspec schema validate ddd-driven`.
- Commit: 6b839cc
- Files:
  - `schemas/ddd-driven/schema.yaml`
  - `schemas/ddd-driven/templates/proposal.md`
  - `schemas/ddd-driven/templates/spec.md`
  - `schemas/ddd-driven/templates/design.md`
  - `schemas/ddd-driven/templates/test-plan.md`
  - `schemas/ddd-driven/templates/tasks.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `schema.yaml` declares `version: 4`.
  - All five templates exist.
  - `openspec schema validate ddd-driven` accepts the schema in a temporary OpenSpec project (the root project uses `spec-driven`).
