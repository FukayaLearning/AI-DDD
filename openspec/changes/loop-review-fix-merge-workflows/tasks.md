# Tasks

## Implementation

- [x] 1.1 Extend `src/config.js` and `ai-ddd.config.json` with optional `loop` configuration (`budgets`, `killSwitchFile`, `killSwitchEnv`)
- [x] 1.2 Extend `src/loop.js` with `checkKillSwitch`, `setKillSwitch`, `evaluateLoopGuard`, `evaluateExitCriteria`, `getMergeAuthority`, `recordReviewCycle`, `planRollback`, and report sections
- [x] 1.3 Wire `ai-ddd loop guard|pause|resume|review-cycle|rollback` in `src/cli.js`
- [ ] 1.4 Update `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md` (synced to root + all 4 examples) and add `docs/loop-workflows.md` (+ stamped `.ja.md`, registered in `ai-ddd.config.json`)

## Verification

- [ ] 2.1 Extend `tests/loop.test.mjs` covering `loop` config, kill switch, pause/resume, budget/retry caps, exit criteria, merge authority, review cycles, rollback planning/audit, CLI subcommands, and report sections
- [ ] 2.2 [verify] Capture verification evidence under `evidence/2.2/` and run milestone full `npm test -- --require-all` + `npm run verify:examples`
