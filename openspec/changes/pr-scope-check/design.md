# Design

## Module `src/pr-scope.js`
- Defaults: `DEFAULT_MAX_FILES = 50`, `DEFAULT_MAX_LINES = 2000` (ISS-0025-FEATURE#1 Option A).
- `extractChangesFromPaths(paths)`: extracts distinct OpenSpec change names from `openspec/changes/<name>/...` and `openspec/changes/archive/<name>/...`.
- `parseNumstat(output)`: sums added/deleted lines from `git diff --numstat <base>...HEAD` (skipping binary `-` rows) and counts changed files (ISS-0025-FEATURE#3 Option A).
- `evaluatePrScope({ files, addedLines, deletedLines, changes, maxFiles, maxLines, allowMultiple, exceptionReason })`:
  - Pure function for deterministic testing.
  - Emits error `[Multiple Changes]` if `changes.length > 1 && !(allowMultiple && exceptionReason.trim())` (ISS-0025-FEATURE#2 Option B).
  - Emits warning `[PR Size Warning]` if `files > maxFiles` or `addedLines + deletedLines > maxLines`.
- `analyzePrScope({ targetDir, base, ... })`: runs `git diff --numstat <base>...HEAD` locally and calls `evaluatePrScope`.

## CLI Subcommand `ai-ddd pr-scope`
- Flags: `--target <dir>`, `--base <ref>` (default `origin/master`), `--max-files <n>`, `--max-lines <n>`, `--allow-multiple`, `--exception-reason <text>`, `--json`.
