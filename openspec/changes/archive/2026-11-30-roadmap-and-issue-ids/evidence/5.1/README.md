# Evidence: task 5.1

- Task: 5.1 [verify] Run `npm test` and `npm run verify:examples` and confirm all suites pass.
- Commit: 49e587f
- Files:
  - `src/roadmap.js`
  - `src/cli.js`
  - `tests/roadmap.test.mjs`
  - `tests/cli.test.mjs`
  - `tests/run-all.mjs`
  - `docs/issues/`
  - `docs/roadmap.md`
  - `docs/roadmap.ja.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - `npm test` runs the CLI/skeleton tests, governance tests, evidence tests, roadmap tests, and all reference example suites.
  - `npm run verify:examples` checks schema/template drift and governance across TypeScript, Python, Go, and Rust examples.
  - The roadmap parser, generation, and check tests pass alongside the existing suites.
