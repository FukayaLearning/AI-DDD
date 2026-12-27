# Design

## Configuration (`src/config.js`, `src/installer.js`)
- Export `VALID_DISTRIBUTIONS = new Set(["docker", "binary", "library"])` from `src/config.js`.
- `buildProjectConfig()` validates optional `distribution` and persists it in `ai-ddd.config.json` when provided.
- `loadProjectConfig()` validates optional `distribution` (or legacy `project.distribution`) and returns `config.distribution` (`"docker" | "binary" | "library" | null`).
- `initProject()` in `src/installer.js` passes `distribution: dist` to `buildProjectConfig()`.

## Module `src/doctor.js`
- Tool probes: `node`, `go`, `python` (tries `python3`, falls back to `python`), `rust` (`cargo`), `docker`, and `playwright` (via `findPlaywrightChromium`).
- `findPlaywrightChromium({ env, homeDir, existsSync, readdirSync })`:
  - Checks `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, then searches `PLAYWRIGHT_BROWSERS_PATH` (when set and not `"0"`), `~/.cache/ms-playwright`, and `~/Library/Caches/ms-playwright` (reverse-sorted) for headless Chromium binaries.
  - Marks `Playwright (Chromium)` as `required: true` and uses `missingDetail` (`Playwright Chromium not found (set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH or run 'npx playwright install chromium')`) instead of `npx not found`.
- Distribution handling (ISS-0024-CHORE#2 Option B):
  - `docker` is marked `required: distribution === "docker"`.
  - If `--dist` is omitted, `readDistribution(targetDir)` reads `distribution` / `project.distribution` from `<targetDir>/ai-ddd.config.json`, falling back to `Distribution:` in `<targetDir>/openspec/config.yaml` (defaults to `null` / optional when absent).
  - Validates explicit and resolved distribution values against `VALID_DISTRIBUTIONS`, throwing on invalid values.
- Returns `{ ok, requireAll, distribution, tools: [{ id, name, required, available, version, command, missingDetail? }], missingRequired, missingOptional }`.
- With `requireAll: true`, `ok` is `false` when any required toolchain is missing.

## CLI Subcommand `ai-ddd doctor` (ISS-0024-CHORE#3 Option A)
- Flags: `--target <dir>`, `--dist <docker|binary|library>`, `--require-all`, `--json`.
- Rejects invalid `--dist` values against `VALID_DISTS` (and catches invalid config distributions) with exit code 1.
- Default mode warns on missing tools and exits 0; `--require-all` exits 1 if any required tool is missing.

## `tests/run-all.mjs`, CI & Docs (ISS-0024-CHORE#1 Option B)
- `tests/run-all.mjs` runs `inspectToolchains` before tests, warning by default and exiting 1 when invoked with `--require-all` and any required toolchain is missing.
- `.github/workflows/pr-check.yml` runs `npm test -- --require-all` so missing toolchains fail CI.
- `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `README.md`, and `README.ja.md` document `ai-ddd doctor` and CI-equivalent local verification (`npm test -- --require-all`).
