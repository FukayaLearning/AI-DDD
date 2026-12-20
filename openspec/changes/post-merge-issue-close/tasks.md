# Tasks

## 1. CLI Implementation
- [x] 1.1 Export `findProposalIssueLine` from `src/roadmap.js` for reuse by post-merge logic.
- [x] 1.2 Implement `src/post-merge.js` (`closeMergedPr`) covering deterministic target identification, fallback parsing, multiple-item handling, archiving (`--skip-specs`), `status: done` update, locale sibling re-stamping, roadmap regeneration, and `--dry-run`.
- [x] 1.3 Wire `ai-ddd roadmap --close` flags (`--changed-files`, `--pr-title`, `--pr-body-file`, `--date`, `--dry-run`, `--json`) and help text into `src/cli.js`.

## 2. GitHub Actions Pipeline & Docs
- [x] 2.1 Add `.github/workflows/post-merge-close.yml` with loop guard, PR metadata collection, `ai-ddd roadmap --close`, verification (`roadmap --check` + `verify`), follow-up PR creation with `Closes #N`, and auto-merge / direct-merge handling.
- [x] 2.2 Update `docs/issue-rules.md` to document `openspec sync` before PR creation and automated post-merge archive/closure.

## 3. Tests & Verification
- [x] 3.1 Add unit/integration tests in `tests/post-merge.test.mjs` and register them in `tests/run-all.mjs`.
- [x] 3.2 [verify] Run `npm test`, `npm run verify:examples`, `node bin/ai-ddd.js roadmap --check --target .`, `node bin/ai-ddd.js glossary --check --target .`, and `node bin/ai-ddd.js verify --target .`, and record evidence under `openspec/changes/post-merge-issue-close/evidence/3.2/`.
- [x] 3.3 Preflight all archive destinations before mutating any change, issue, translation, or roadmap, and add a multi-target collision regression test (PR #35 review feedback).
