# Evidence: Task 3.2

- Task: 3.2 [verify] Run the CLI tests and the `glossary --check` command, including JSON output.
- Commit: 38c6bea
- Files:
  - `src/cli.js`
  - `tests/cli.test.mjs`
  - `src/glossary.js`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `node tests/cli.test.mjs` passes all existing CLI suites plus the new glossary block.
  - `ai-ddd glossary --check --target .` reports PASS with 40 English and 40 Japanese terms.
  - `--json` emits `ok: true`, `skipped: false`, and term counts without errors.
  - The CLI test also covers the skip path and the failing path (`[Missing Required Term]`, non-zero exit with JSON errors).
