# Evidence: task 8.5

- Task: 8.5 [verify] Generate `evidence/index.md` for all `[verify]` tasks and verify the evidence set and change artifacts.
- Commit: c4f60f0 (verified_head before the task 8.5 commit; this evidence is committed with task 8.5)
- Files:
  - `evidence/index.md`
  - `evidence/1.3/` through `evidence/8.4/`
  - `evidence/8.5/check.sh`
  - `openspec/changes/strengthen-ddd-model-integrity/tasks.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `ai-ddd evidence --check --change strengthen-ddd-model-integrity` reports every completed `[verify]` task as verified.
  - `openspec validate strengthen-ddd-model-integrity --strict` accepts the change artifacts.
  - `evidence/index.md` lists every `[verify]` task exactly once with its task commit, checked files, evidence path, and result.
