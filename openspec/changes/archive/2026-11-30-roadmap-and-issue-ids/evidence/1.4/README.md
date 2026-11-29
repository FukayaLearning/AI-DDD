# Evidence: task 1.4

- Task: 1.4 [verify] Run `node tests/roadmap.test.mjs` and confirm all roadmap parser, ID, generation, and check cases pass.
- Commit: b807427
- Files:
  - `src/roadmap.js`
  - `tests/roadmap.test.mjs`
  - `tests/run-all.mjs`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - Front-matter parser handles scalar keys, inline comments, quoted values, and rejects unterminated front-matter.
  - Issue IDs accept `ISS-<NNNN>-<TYPE>` and `ISS2-<NNNN>-<TYPE>` with the required widths.
  - File name / `id` mismatch and missing required fields are reported.
  - Roadmap generation excludes `done` / `rejected` and selects `title` / `title_ja` by locale.
  - `checkRoadmap` rejects duplicates, invalid status/category/date, missing change, missing proposal `Issue:` line, orphan references, and stale/missing roadmaps, and skips when `docs/issues/` is absent.
