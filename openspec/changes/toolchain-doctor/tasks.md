# Tasks

## 1. Implementation
- [x] 1.1 Create `src/doctor.js` with `inspectToolchains` and `formatDoctorReport`.
- [x] 1.2 Add `ai-ddd doctor` subcommand and `--require-all` / `--dist` / `--json` flags in `src/cli.js`.
- [ ] 1.3 Update `tests/run-all.mjs` to detect missing toolchains (warn by default, fail with `--require-all`) and add `tests/doctor.test.mjs`.
- [ ] 1.4 [verify] Run `node tests/doctor.test.mjs` and `node bin/ai-ddd.js doctor`, recording evidence under `evidence/1.4/`.

## 2. Final Verification
- [ ] 2.1 [verify] Add `i18n/ja/` translations, mark `ISS-0024-CHORE` as `review`, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.
