# Evidence: Task 7.1

- Task: 7.1 [verify] Run `npm test` and `npm run verify:examples` and confirm all suites pass.
- Commit: 87adf7b
- Files:
  - `tests/run-all.mjs`
  - `tests/glossary.test.mjs`
  - `src/glossary.js`
  - `src/cli.js`
  - `docs/glossary.md`
  - `docs/glossary.ja.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `npm test` runs the CLI/skeleton, governance, evidence, roadmap, glossary, and all four example suites.
  - The glossary test suite passes as part of `npm test`.
  - `npm run verify:examples` reports zero drift and governance PASS for TypeScript, Python, Go, and Rust.
  - Final line: `EXIT_CODE=0`.
