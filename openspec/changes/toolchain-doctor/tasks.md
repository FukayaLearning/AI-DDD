# Tasks

## 1. Implementation
- [x] 1.1 Create `src/doctor.js` with `inspectToolchains` and `formatDoctorReport`.
- [x] 1.2 Add `ai-ddd doctor` subcommand and `--require-all` / `--dist` / `--json` flags in `src/cli.js`.
- [x] 1.3 Update `tests/run-all.mjs` to detect missing toolchains (warn by default, fail with `--require-all`) and add `tests/doctor.test.mjs`.
- [x] 1.4 [verify] Run `node tests/doctor.test.mjs` and `node bin/ai-ddd.js doctor`, recording evidence under `evidence/1.4/`.

## 2. Final Verification
- [x] 2.1 [verify] Add `i18n/ja/` translations, mark `ISS-0024-CHORE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.

## 3. PR #43 Review Fixes
- [x] 3.1 Persist and validate `distribution` in `src/config.js` and `src/installer.js`, and update `readDistribution()` in `src/doctor.js` with `openspec/config.yaml` fallback.
- [x] 3.2 Fix Playwright Chromium detection, required status, and missing-tool messaging in `src/doctor.js`, and validate `--dist` against `VALID_DISTS` in `src/cli.js`.
- [x] 3.3 Update `.github/workflows/pr-check.yml` to run `npm test -- --require-all` and expand `tests/doctor.test.mjs` for distribution resolution, Playwright Chromium detection, and invalid `--dist` rejection.
- [x] 3.4 Document `ai-ddd doctor` and CI-equivalent local toolchain verification in `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `README.md`, and `README.ja.md`.
- [x] 3.5 [verify] Run unit tests, `ai-ddd doctor --require-all`, `roadmap --check`, `glossary --check`, `verify`, `evidence --check`, and `npm run verify:examples`, recording evidence under `evidence/3.5/`.
