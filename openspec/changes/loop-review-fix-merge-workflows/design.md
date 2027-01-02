# Design

## Approach

Extend existing configuration and loop state modules backward-compatibly:

1. **`src/config.js`**:
   - Add `DEFAULT_LOOP_CONFIG = { budgets: { maxChanges: 20, maxIterations: 50, maxRetriesPerChange: 3 }, killSwitchFile: ".ai-ddd/loop-pause", killSwitchEnv: "AI_DDD_LOOP_PAUSE" }`.
   - Validate optional `raw.loop` in `loadProjectConfig`: positive integers for budgets, non-empty strings for `killSwitchFile` and `killSwitchEnv`.
   - Add matching `loop` block to root `ai-ddd.config.json`.
2. **`src/loop.js`**:
   - Backward-compatibly default `reviewCycles` (`[]`), `rollbacks` (`[]`), and `iterations` (`0`) when reading v1 `state.json`.
   - `checkKillSwitch({ targetDir, config, env })`: checks pause file existence and truthy env value (`1`, `true`, `yes`, `on`).
   - `setKillSwitch({ targetDir, config, paused, reason })`: creates/removes the kill-switch file with timestamp and optional reason.
   - `evaluateLoopGuard({ targetDir, runId, change, config, env })`: checks kill switch, `changes.length <= maxChanges` (or `< maxChanges` when introducing a new change), `iterations < maxIterations`, and per-change retry count `< maxRetriesPerChange`.
   - `evaluateExitCriteria({ deterministicPassed, blockingFindings, reportComplete })`: returns `{ canExit, reasons }`.
   - `getMergeAuthority({ mode, targetBranch, config })`: single source of truth aligned with `git.baseBranch`, `git.integrationBranch`, `git.batchBranchPatterns`, and `git.hootlMergePolicy`.
   - `recordReviewCycle(...)`: appends review cycle record, increments `iterations`, updates `state.json`.
   - `planRollback({ targetDir, runId, commitSha, reason, execute, config, now })`: validates `commitSha` format, detects merge commit vs single-parent commit (defaulting to `git revert -m 1 --no-edit <sha>` for merge commits or `git revert --no-edit <sha>` otherwise), optionally runs it when `execute: true`, and records audit entries in `state.rollbacks` and `config.git.hootlMergePolicy.auditLogPath`.
   - Render `## AI Review Cycles`, `## Budget Usage`, and `## Rollbacks` sections in `renderLoopReport`.
3. **`src/cli.js`**:
   - Wire `guard`, `pause`, `resume`, `review-cycle`, and `rollback` under `ai-ddd loop`.
4. **Skills & Docs**:
   - Update `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md` (synced across root and all 4 examples) and add `docs/loop-workflows.md` (+ stamped `.ja.md`).
