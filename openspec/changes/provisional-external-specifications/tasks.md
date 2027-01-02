# Tasks

## Implementation

- [x] 1.1 Implement `src/provisional.js` (`DECISION_CLASSES`, `PROVISIONAL_BOUNDARIES`, `PROVISIONAL_RESOLUTIONS`, `resolveConfigValue`, `loadProvisionalConfig`, `validateProvisionalBoundary`, `resolveProvisionalTodo`)
- [x] 1.2 Extend `src/leakage.js` with the `env-access` rule
- [x] 1.3 Wire `ai-ddd loop todo-resolve` in `src/cli.js` (and ensure `src/loop.js` exports helpers cleanly if needed)
- [x] 1.4 Add `## Provisional External Specifications` to `schemas/ddd-driven/templates/design.md` (keeping schema version `4`), update `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md`, and sync root + all 4 examples
- [x] 1.5 Add `docs/provisional-specs.md` (+ stamped `docs/provisional-specs.ja.md`) and register in `ai-ddd.config.json` `verification.docs`

## Verification

- [x] 2.1 Add `tests/provisional.test.mjs` and register it in `tests/run-all.mjs` (covering decision classes, env/config/default precedence, UI copy boundary rejection, TODO resolve lifecycle, `env-access` leakage rule, and template/skill sync)
- [x] 2.2 [verify] Capture verification evidence under `evidence/2.2/` (`check.sh`, `result.txt`, `README.md`) confirming tests, `check-drift.mjs`, `verify --profile docs`, `roadmap --check`, and `openspec validate --strict`
