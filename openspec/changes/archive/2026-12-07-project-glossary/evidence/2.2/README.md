# Evidence: Task 2.2

- Task: 2.2 [verify] Run `node tests/glossary.test.mjs` and confirm all glossary reference-integrity cases pass.
- Commit: aae9451
- Files:
  - `src/glossary.js`
  - `tests/glossary.test.mjs`
  - `tests/run-all.mjs`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - A valid bilingual glossary passes with matching term counts.
  - A missing master file skips the check with exit code 0.
  - A missing Japanese sibling, missing required term, term-ID mismatch, and stale translation all fail.
  - Broken relative links, broken anchors, and links escaping the target all fail.
  - External URLs are ignored and do not cause network access.
