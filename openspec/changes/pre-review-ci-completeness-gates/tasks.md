# Tasks

## 1. Link Checker, Verifier Profile & Evidence Skip

- [x] 1.1 Implement `src/docs-links.js` (`checkDocsLinks`) with line-numbered relative link and anchor verification across `README`, `docs`, `openspec/specs`, and `examples`; run against `.` and fix any genuine broken relative links discovered
- [x] 1.2 Extend `src/verifier.js`, `src/evidence.js`, `src/tracer.js`, and `src/cli.js` with `checkAgentsClaudeSync`, `--profile <ddd|docs>`, zero-active-change `skipped: true` logging in `evidence --check`, and traceability matrix freshness check
- [x] 1.3 Update `.github/workflows/pr-check.yml` with `verify --profile docs`, `evidence --check`, active-change `openspec validate --strict` + `openspec validate --specs`, `diff -u AGENTS.md CLAUDE.md`, and example traceability freshness

## 2. Tests & Verification

- [ ] 2.1 Add `tests/docs-links.test.mjs` testing broken links/anchors with `file:line`, `AGENTS.md`/`CLAUDE.md` drift, `verify --profile docs`, `evidence --check` zero-change skip, and stale traceability matrix; register in `tests/run-all.mjs`
- [ ] 2.2 [verify] Run `node tests/docs-links.test.mjs`, `npm test -- --require-all`, `npm run verify:examples`, `node bin/ai-ddd.js verify --profile docs --target .`, and `openspec validate pre-review-ci-completeness-gates --strict`, capturing evidence under `openspec/changes/pre-review-ci-completeness-gates/evidence/2.2/`
