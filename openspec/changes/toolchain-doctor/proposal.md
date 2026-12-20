# Proposal
Issue: ISS-0024-CHORE

## Why
When a developer's machine lacks a toolchain (such as Go), `npm test` silently skips that language's verification and passes locally, causing failures to surface only in CI.

## What Changes
- Add `src/doctor.js` implementing `inspectToolchains({ distribution, targetDir, runner })` to probe `node`, `go`, `python3`/`python`, `cargo` (Rust), `docker` (required only when `distribution === "docker"` per ISS-0024-CHORE#2 Option B), and `playwright`.
- Expose `ai-ddd doctor [--target <dir>] [--dist <docker|binary|library>] [--require-all] [--json]` in `src/cli.js` (ISS-0024-CHORE#3 Option A).
- Update `tests/run-all.mjs` to run the toolchain check before tests, warning by default and failing with exit code 1 when `--require-all` is passed (ISS-0024-CHORE#1 Option B).
- Add unit tests in `tests/doctor.test.mjs` and wire them into `tests/run-all.mjs`.

## Impact
- `src/doctor.js` (new)
- `src/cli.js`
- `tests/run-all.mjs`, `tests/doctor.test.mjs` (new)
- `docs/issues/ISS-0024-CHORE.md`, `docs/issues/ISS-0024-CHORE.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- Decided parameters:
  - ISS-0024-CHORE#1: Option B (warn by default, `--require-all` fails in CI)
  - ISS-0024-CHORE#2: Option B (Docker required only when distribution is `docker`)
  - ISS-0024-CHORE#3: Option A (CLI subcommand `ai-ddd doctor`)
