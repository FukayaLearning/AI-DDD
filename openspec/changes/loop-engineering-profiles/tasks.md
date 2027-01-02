# Tasks

> Git discipline (when under Git control): Confirm the working branch (`epic/loop-engineering` or a dedicated feature branch) and commit the post-propose planning artifacts before starting Task 1. Commit once per completed task (including its `tasks.md` checkbox update) before moving to the next task.

## 1. Core Loop CLI & Multi-Agent Skills

- [ ] 1.1 Implement `src/loop.js` (`initLoopRun`, `recordCheckpoint`, `generateLoopReport`, `formatPrSummary`, `checkLoopRuns`) managing `docs/loops/<run-id>/state.json` and `report.md`, and verify the module imports cleanly with Node.js built-ins only
- [ ] 1.2 Wire `ai-ddd loop <init|checkpoint|report|check>` into `src/cli.js` (including `--json` and help text) and verify `node bin/ai-ddd.js loop --help` / `--check --target .` run as expected
- [ ] 1.3 Author `skills/loop-hotl/SKILL.md` and `skills/loop-hootl/SKILL.md` and install them under root `.{agents,claude,github,hermes}/skills/{loop-hotl,loop-hootl}/SKILL.md`, verifying all 8 root copies match the canonical files
- [ ] 1.4 Extend `src/installer.js`, `scripts/check-drift.mjs`, and `examples/{typescript,python,go,rust}/` to distribute and verify `ddd-workflow`, `loop-hotl`, and `loop-hootl` skills, verifying `node scripts/check-drift.mjs` exits 0
- [ ] 1.5 Register the 7 new platform meta terms (`Loop Engineering`, `HITL`, `HOTL`, `HOOTL`, `Execution Profile`, `Batch Branch`, `Provisional Specification`) in `docs/glossary.md` and `docs/glossary.ja.md`, re-stamp `docs/glossary.ja.md`, and verify `node bin/ai-ddd.js glossary --check --target .` passes

## 2. Tests & End-to-End Verification

- [ ] 2.1 Add unit and CLI tests in `tests/loop.test.mjs`, register it in `tests/run-all.mjs`, update `tests/cli.test.mjs` if installer skill assertions enumerate installed skills, and verify `node tests/loop.test.mjs` passes
- [ ] 2.2 [verify] Run `npm test`, `npm run verify:examples`, `node bin/ai-ddd.js glossary --check --target .`, `node bin/ai-ddd.js roadmap --check --target .`, and `openspec validate loop-engineering-profiles --strict`, capturing POSIX `check.sh`, `result.txt` (ending with `EXIT_CODE=0`), and `README.md` under `openspec/changes/loop-engineering-profiles/evidence/2.2/`

## Workflow follow-up

- Run `openspec sync` for `loop-engineering` before integrating into the EPIC/release branch.
- Initialize the live `epic-loop-engineering` loop run with `ai-ddd loop init --run-id epic-loop-engineering --mode HOTL --unit epic/loop-engineering` to execute the remaining EPIC issues in HOTL mode.
