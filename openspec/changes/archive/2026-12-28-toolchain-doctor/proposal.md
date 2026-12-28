# Proposal
Issue: ISS-0024-CHORE

## Why
When a developer's machine lacks a toolchain (such as Go), `npm test` silently skips that language's verification and passes locally, causing failures to surface only in CI.

## What Changes
- Persist and validate `distribution` in `ai-ddd.config.json` via `src/config.js` (`VALID_DISTRIBUTIONS`, `buildProjectConfig`, `loadProjectConfig`) and `src/installer.js` (`initProject`), and resolve it in `src/doctor.js` with a fallback to `Distribution:` in `openspec/config.yaml`.
- Add `src/doctor.js` implementing `findPlaywrightChromium`, `inspectToolchains({ distribution, targetDir, runner, playwrightFinder, env })`, and `formatDoctorReport` to probe `node`, `go`, `python3`/`python`, `cargo` (Rust), `docker` (required only when `distribution === "docker"` per ISS-0024-CHORE#2 Option B), and Playwright headless Chromium via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, `PLAYWRIGHT_BROWSERS_PATH`, and `~/.cache/ms-playwright` (required alongside language toolchains, with an accurate missing-tool message).
- Expose `ai-ddd doctor [--target <dir>] [--dist <docker|binary|library>] [--require-all] [--json]` in `src/cli.js` (ISS-0024-CHORE#3 Option A), rejecting invalid `--dist` values against `VALID_DISTS`.
- Update `tests/run-all.mjs` to run the toolchain check before tests, warning by default and failing with exit code 1 when `--require-all` is passed (ISS-0024-CHORE#1 Option B), and update `.github/workflows/pr-check.yml` to run `npm test -- --require-all`.
- Add and expand unit/CLI tests in `tests/doctor.test.mjs` and wire them into `tests/run-all.mjs`.
- Document `ai-ddd doctor` and CI-equivalent local toolchain verification (`npm test -- --require-all`) in `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `README.md`, and `README.ja.md`.

## Impact
- `src/config.js`, `src/installer.js`
- `src/doctor.js` (new)
- `src/cli.js`
- `.github/workflows/pr-check.yml`
- `tests/run-all.mjs`, `tests/doctor.test.mjs` (new)
- `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `README.md`, `README.ja.md`
- `docs/issues/ISS-0024-CHORE.md`, `docs/issues/ISS-0024-CHORE.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- Decided parameters:
  - ISS-0024-CHORE#1: Option B (warn by default, `--require-all` fails in CI)
  - ISS-0024-CHORE#2: Option B (Docker required only when distribution is `docker`)
  - ISS-0024-CHORE#3: Option A (CLI subcommand `ai-ddd doctor`)
