# Evidence: task 2.3

- Task: 2.3 [verify] Run `node tests/cli.test.mjs` and confirm the roadmap subcommand's normal, abnormal, and skip cases pass.
- Commit: c6b6c63
- Files:
  - `src/cli.js`
  - `src/roadmap.js`
  - `tests/cli.test.mjs`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `ai-ddd roadmap --write` generates `docs/roadmap.md` and `docs/roadmap.ja.md`.
  - `ai-ddd roadmap --check` passes for a consistent roadmap and reports `PASS`.
  - `ai-ddd roadmap --check --json` returns the report with `ok: true` and the issue count.
  - An invalid `status` makes `--check` exit non-zero with `FAIL`.
  - `ai-ddd roadmap --check` skips projects without `docs/issues/` and returns exit code 0.
