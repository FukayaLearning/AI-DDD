# Proposal

Issue: ISS-0059-FEATURE

## Why

Autonomous and batch loops need explicit stopping conditions, independent review/fix cycle tracking, mode-appropriate merge authority, run-level budget limits, a repository-level kill switch, and a safe revert procedure so AI can iterate safely without self-confirmation, infinite loops, or unrecoverable merges.

## What Changes

- Extend `src/config.js` and `ai-ddd.config.json` with optional `loop` configuration (`budgets.maxChanges`, `budgets.maxIterations`, `budgets.maxRetriesPerChange`, `killSwitchFile`, `killSwitchEnv`).
- Extend `src/loop.js` (backward-compatibly defaulting v1 `state.json` fields) with `checkKillSwitch`, `setKillSwitch`, `evaluateLoopGuard`, `evaluateExitCriteria`, `getMergeAuthority`, `recordReviewCycle`, and `planRollback`, and render `## AI Review Cycles`, `## Budget Usage`, and `## Rollbacks` sections in `report.md`.
- Add `ai-ddd loop guard|pause|resume|review-cycle|rollback` subcommands in `src/cli.js`.
- Update `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md` (synced across root and all 4 examples) and add `docs/loop-workflows.md` (+ stamped `.ja.md`, registered in `ai-ddd.config.json`).
- Extend `tests/loop.test.mjs` and capture verification evidence (including a milestone full `npm test -- --require-all` and `npm run verify:examples`).

## Capabilities

### Modified Capabilities

- `loop-engineering`: Independent review/fix cycle tracking, exit/retry criteria, `ISS-0057#4`-aligned merge authority, run budgets, kill switch, rollback procedure, and workflow documentation.

## Impact

- Modified modules: `src/config.js`, `src/loop.js`, `src/cli.js`, `ai-ddd.config.json`, `tests/loop.test.mjs`.
- New doc: `docs/loop-workflows.md` (+ `docs/loop-workflows.ja.md`).
- Synced skills: `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md` across root and all 4 examples.
- Backward-compatible extension to `state.json` schema v1.
