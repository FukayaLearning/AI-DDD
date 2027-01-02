# Tasks

## Implementation

- [x] 1.1 Extend `src/roadmap.js` with `ORIGINS`, `origin`/`parent`/`delegated_at` parsing and validation, `delegated:<date>` rendering, `checkSubIssueCreation`, and `buildIssueFlowReport`
- [x] 1.2 Wire `ai-ddd roadmap --flow` and `ai-ddd loop sub-issue-check` in `src/cli.js`
- [ ] 1.3 Update `docs/issue-rules.md` (+ stamped `.ja.md`) and `skills/loop-hootl/SKILL.md` (synced to root + all 4 examples)

## Verification

- [ ] 2.1 Extend `tests/roadmap.test.mjs` and `tests/loop.test.mjs` covering AI Sub-Issue provenance, validation errors, dedup, rate caps, escalation, `roadmap --flow`, and `loop sub-issue-check`
- [ ] 2.2 [verify] Capture verification evidence under `evidence/2.2/` (`check.sh`, `result.txt`, `README.md`)
