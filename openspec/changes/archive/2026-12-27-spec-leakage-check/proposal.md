# Proposal
Issue: ISS-0021-FEATURE

## Why
The `ddd-schema` specification forbids implementation leakage in domain specifications, but `ai-ddd verify` currently has no mechanical check for it. Reviewers must scan every specification manually for error codes, architectural role names, and technology details.

## What Changes
- Add `src/leakage.js` implementing `checkSpecLeakage(targetDir, config)` to scan English base spec files (`openspec/specs/**/spec.md` and `openspec/changes/*/specs/**/spec.md`, excluding `archive/`, `i18n/`, `design.md`, and translations like `spec.ja.md` per ISS-0021-FEATURE#2 Option A).
- Detect default implementation-leakage patterns (error codes `ERR_*`/`E_*`, architectural roles `Controller`/`Repository`/`Mapper`/`Gateway`/`DTO`, technology terms like `SELECT`/`INSERT`/`UPDATE`/`DELETE`/`HTTP`/`HTTPS`/`JSON`/`YAML`/`SQL`/`Playwright`/`React`/etc.) plus configurable `specLeakage.allowlist` and `specLeakage.denylist` (ISS-0021-FEATURE#1 Option B).
- Integrate `checkSpecLeakage` into `verifyProject` in `src/verifier.js` for `ddd-driven` projects (`specLeakage.enabled !== false`) so specs are checked incrementally as changes are reviewed without bulk-rewriting existing platform docs (ISS-0021-FEATURE#3 Option B).
- Add unit tests in `tests/leakage.test.mjs` and wire them into `tests/run-all.mjs`.

## Impact
- `src/leakage.js` (new)
- `src/verifier.js`
- `tests/leakage.test.mjs` (new), `tests/run-all.mjs`
- `docs/issues/ISS-0021-FEATURE.md`, `docs/issues/ISS-0021-FEATURE.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- Decided parameters:
  - ISS-0021-FEATURE#1: Option B (fixed patterns + configurable allowlist/denylist)
  - ISS-0021-FEATURE#2: Option A (English base `spec.md` only)
  - ISS-0021-FEATURE#3: Option B (incremental adoption on changed specs)
