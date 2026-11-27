# Evidence: task 8.2

- Task: 8.2 [verify] Implement `ai-ddd evidence --check [--change <name>] [--target <dir>] [--json]` and its unit tests.
- Commit: e569b5e (verified_head before the task 8.2 commit; this evidence is committed with task 8.2)
- Files:
  - `src/evidence.js`
  - `src/cli.js`
  - `tests/evidence.test.mjs`
  - `tests/run-all.mjs`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - Missing `README.md` is reported.
  - Missing `Task:`/`Commit:`/`Files:`/`Result:` labels are reported.
  - Missing `check.sh`/`result.txt` and `review.md` are reported.
  - Complete executable evidence and context-review evidence pass.
  - Archived changes are ignored.
  - Pending `[verify]` tasks are not required yet.
  - `--change` limits the check to the selected change and rejects an unknown change.
