# Proposal

Issue: ISS-0058-FEATURE

## Why

When an external, user-visible specification is not yet finalized during an AI development loop, waiting for a human stalls execution while hardcoding provisional values forces unnecessary code and release churn later. A clear decision taxonomy, configurable precedence rule, `presentation/i18n/` boundary, `spec-leakage` rule, and TODO cleanup lifecycle let loops keep moving without losing traceability or leaking implementation details into `spec.md`.

## What Changes

- Add `src/provisional.js` implementing decision classes, startup configuration resolution (`env > config file > built-in default`), `presentation/i18n/` boundary validation, and provisional TODO resolution (`promoted-permanent` | `retired-fixed`).
- Add `ai-ddd loop todo-resolve --run-id <id> --todo-id <tid> --resolution <promoted-permanent|retired-fixed>` in `src/cli.js` and update `src/loop.js` to persist resolution metadata and render it cleanly in loop reports.
- Extend `src/leakage.js` with the `env-access` default rule catching `process.env.*`, `os.environ`, `os.getenv`, `os.Getenv`, and `env::var` references in English base `spec.md` files.
- Add a `## Provisional External Specifications` section to `schemas/ddd-driven/templates/design.md` (keeping schema version `4`), and synchronize `schemas/ddd-driven/` across all 4 reference examples.
- Update `skills/ddd-workflow/SKILL.md`, `skills/loop-hotl/SKILL.md`, and `skills/loop-hootl/SKILL.md` (synchronized to root tool directories and all 4 reference examples).
- Add `docs/provisional-specs.md` (plus stamped `docs/provisional-specs.ja.md`) and register it in `ai-ddd.config.json` `verification.docs`.
- Add unit tests in `tests/provisional.test.mjs` and register them in `tests/run-all.mjs`.

## Capabilities

### New Capabilities

- `provisional-specs`: Decision classification, startup configuration precedence, `presentation/i18n/` boundary, provisional TODO cleanup lifecycle, and platform guidance for non-blocking provisional external specifications.

### Modified Capabilities

- `spec-leakage`: Detect raw environment-variable access expressions in English base `spec.md` files via the `env-access` rule.
- `ddd-schema`: Document the `## Provisional External Specifications` section in the `ddd-driven` `design.md` template without bumping schema version `4`.

## Impact

- New module: `src/provisional.js`, `tests/provisional.test.mjs`, `docs/provisional-specs.md` (+ `.ja.md`).
- Modified modules: `src/leakage.js`, `src/loop.js`, `src/cli.js`, `ai-ddd.config.json`, `tests/run-all.mjs`.
- Synced schema and skills: `schemas/ddd-driven/templates/design.md`, `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md` across root and `examples/{typescript,python,go,rust}/`.
- Non-breaking additive CLI subcommand and template section; schema version remains `4`.
