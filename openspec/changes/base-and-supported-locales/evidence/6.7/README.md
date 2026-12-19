# Evidence: Task 6.7

- Task: 6.7 [verify] Update `tests/cli.test.mjs` to verify generated `translations.lock.json` and CLI `ai-ddd i18n stamp` catalog workflow across generated skeletons, re-run `node tests/cli.test.mjs`, and record evidence.
- Commit: 99f9120
- Files:
  - `src/skeletons/typescript.js`
  - `src/skeletons/python.js`
  - `src/skeletons/go.js`
  - `src/skeletons/rust.js`
  - `tests/cli.test.mjs`
- Command: `sh openspec/changes/base-and-supported-locales/evidence/6.7/check.sh`
- Result: PASS (see `result.txt`)
