# Proposal
Issue: ISS-0056-FEATURE

## Why

The current OpenSpec workflow assumes per-change human review (`HITL`) and has no explicit execution profile, dedicated skill entry point, deterministic loop state, or unified report format for multi-change (`HOTL`) and autonomous (`HOOTL`) development. Defining first-class review modes and shipping `loop-hotl` / `loop-hootl` skills together with `ai-ddd loop` CLI state management unblocks the Loop Engineering EPIC (`epic/loop-engineering`) so subsequent issues can be executed in HOTL mode.

## What Changes

- Define `HITL`, `HOTL`, and `HOOTL` as first-class review modes and execution profiles with explicit review units, boundaries, and human responsibilities.
- Add `src/loop.js` and wire `ai-ddd loop <init|checkpoint|report|check>` in `src/cli.js` to deterministically manage loop state (`docs/loops/<run-id>/state.json`), checkpoints, structured reports (`docs/loops/<run-id>/report.md`), and PR summary labels (`Mode: <HITL|HOTL|HOOTL>`, `Review-Unit: <unit>`).
- Add dedicated AI-DDD skills `skills/loop-hotl/SKILL.md` and `skills/loop-hootl/SKILL.md` alongside the existing OpenSpec skills, install them in the root repository under `.{agents,claude,github,hermes}/skills/`, and extend `src/installer.js`, `scripts/check-drift.mjs`, and `examples/*` to distribute and verify them without drift.
- Align report schema and storage with `docs/reviews/` conventions (`ISS-0018-FEATURE` / `ISS-0008-CHORE`) and register 7 new platform meta terms (`Loop Engineering`, `HITL`, `HOTL`, `HOOTL`, `Execution Profile`, `Batch Branch`, `Provisional Specification`) in `docs/glossary.md` and `docs/glossary.ja.md`.
- Record the agreed decisions from `ISS-0056-FEATURE`:
  - Parameter 1 (Option A): Review mode is selected by invoked skill and work unit (`openspec-propose` = HITL, `loop-hotl` = HOTL, `loop-hootl` = HOOTL).
  - Parameter 2 (Option A): Mode and review unit are recorded in loop run/change metadata and echoed in PR title/body labels.
  - Parameter 3 (Option A): HOTL/HOOTL reports include spec diff, provisional TODOs, verification evidence, product behavior summary, and issue-flow summary.
  - Parameter 4 (Option A): Dedicated AI-DDD skills coexist alongside existing OpenSpec skills.
  - Parameter 5 (Option A): Unified persistent report storage (`docs/loops/<run-id>/` aligned with `docs/reviews/`) plus PR body summary.
  - Parameter 6 (Option A): Skills handle reasoning/orchestration while `ai-ddd` CLI deterministically manages loop state, checkpoints, and report validation.

## Capabilities

### New Capabilities
- `loop-engineering`: Defines first-class `HITL`/`HOTL`/`HOOTL` review modes and execution profiles, dedicated multi-agent `loop-hotl`/`loop-hootl` skills, deterministic `ai-ddd loop` state/checkpoint/report CLI management, unified structured reporting with PR metadata labels, and platform glossary registration.

### Modified Capabilities

*(None. Existing capabilities such as `pr-scope-check`, `post-merge-close`, `issue-roadmap`, and `pre-review-sync` are deferred to `ISS-0057`, `ISS-0019`, and `ISS-0060`.)*

## Impact

- New files: `src/loop.js`, `skills/loop-hotl/SKILL.md`, `skills/loop-hootl/SKILL.md`, `tests/loop.test.mjs`, and synced copies under `.{agents,claude,github,hermes}/skills/{loop-hotl,loop-hootl}/SKILL.md` (root and `examples/{typescript,python,go,rust}/`).
- Modified files: `src/cli.js`, `src/installer.js`, `scripts/check-drift.mjs`, `tests/run-all.mjs`, `tests/cli.test.mjs` (if skill list assertions exist), `docs/glossary.md`, `docs/glossary.ja.md`.
- Zero new runtime npm dependencies (pure Node.js built-ins only).
