# Design

## Module `src/doctor.js`
- Tool probes: `node`, `go`, `python` (tries `python3`, falls back to `python`), `rust` (`cargo`), `docker`, `playwright` (`npx --no-install playwright --version`).
- Distribution handling (ISS-0024-CHORE#2 Option B):
  - `docker` is marked `required: distribution === "docker"`.
  - If `--dist` is omitted, reads `distribution` from `<targetDir>/ai-ddd.config.json` when present (defaults to optional for platform repos without `distribution`).
- Returns `{ ok, requireAll, distribution, tools: [{ id, name, required, available, version, command }], missingRequired, missingOptional }`.
- With `requireAll: true`, `ok` is `false` when any required toolchain is missing (or any language toolchain is missing when running full multi-language verification).

## CLI Subcommand `ai-ddd doctor` (ISS-0024-CHORE#3 Option A)
- Flags: `--target <dir>`, `--dist <docker|binary|library>`, `--require-all`, `--json`.
- Default mode warns on missing tools and exits 0; `--require-all` exits 1 if any required tool is missing.

## `tests/run-all.mjs` (ISS-0024-CHORE#1 Option B)
- Runs `inspectToolchains` before tests.
- Prints warnings for missing toolchains by default.
- Exits 1 when invoked with `--require-all` and any toolchain is missing.
