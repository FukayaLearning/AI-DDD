# Design

## Module `src/pr-scope.js`
- Defaults: `DEFAULT_MAX_FILES = 50`, `DEFAULT_MAX_LINES = 2000` (ISS-0025-FEATURE#1 Option A).
- `validateThreshold(value, name)`: validates that `maxFiles` and `maxLines` are non-negative finite safe integers (rejects `NaN`, empty strings, negative numbers, `Infinity`, and decimals).
- `extractChangesFromPaths(paths)`: extracts distinct OpenSpec change names from `openspec/changes/<name>/...` and `openspec/changes/archive/<entry>/...`. When an active `<name>` and an archived `archive/(?:YYYY-MM-DD-)?<name>` both appear for the same change name, collapses active `<name>` into the archived entry so archiving a single change counts as 1 change (while two distinct changes or two archive entries still fail).
- `parseNumstat(output)`:
  - Primary mode (`-z` NUL-delimited output from `git diff --numstat -z <base>...HEAD`): counts each changed file once, sums added/deleted lines (skipping binary `-` rows), preserves unquoted non-ASCII paths, and extracts both old and new paths from rename/copy records (`<add>\t<del>\t\0<old>\0<new>\0`).
  - Fallback newline mode: expands `{old => new}` and `old => new` rename formats via `expandGitRenamePath()` while counting renamed files once.
- `extractExceptionReasonFromPrBody(body)`: strips HTML comments, reads either a `## Exception Reason` / `## Multiple Changes Exception` / `## 例外理由` section or an `Exception-Reason:` / `review:exception reason:` / `例外理由:` line, and rejects placeholders (`none`, `n/a`, `na`, `-`, `tbd`, `なし`, `該当なし`, `特になし`).
- `evaluatePrScope({ files, addedLines, deletedLines, changes, maxFiles, maxLines, allowMultiple, exceptionReason })`:
  - Pure function for deterministic testing; validates `maxFiles` and `maxLines` via `validateThreshold`.
  - Emits error `[Multiple Changes]` if `changes.length > 1 && !(allowMultiple && exceptionReason.trim())` (ISS-0025-FEATURE#2 Option B).
  - Emits warning `[PR Size Warning]` if `files > maxFiles` or `addedLines + deletedLines > maxLines`.
- `analyzePrScope({ targetDir, base, ... })`: validates thresholds first, runs `git diff --numstat -z <base>...HEAD` locally (ISS-0025-FEATURE#3 Option A), and calls `evaluatePrScope`.

## CLI Subcommand `ai-ddd pr-scope`
- Flags: `--target <dir>`, `--base <ref>` (default `origin/master`), `--max-files <n>`, `--max-lines <n>`, `--allow-multiple`, `--exception-reason <text>`, `--pr-body-file <file>`, `--json`.
- Raw string values of `--max-files` / `--max-lines` are validated directly (without `Number(...)` coercion) and invalid values exit with code 1.
- When `--exception-reason` is omitted/blank and `--pr-body-file` is provided, extracts the reason via `extractExceptionReasonFromPrBody`.

## CI Gate & Documentation
- `.github/workflows/pr-check.yml`: triggers on `[opened, synchronize, reopened, labeled, unlabeled, edited]` and runs `ai-ddd pr-scope --target . --base "origin/${{ github.base_ref }}" --pr-body-file "$RUNNER_TEMP/pr-body.md"` (adding `--allow-multiple` when the `review:exception` label is present).
- `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `.github/pull_request_template.md`, `README.md`, and `README.ja.md`: document `1 PR = 1 change`, `ai-ddd pr-scope`, thresholds (`50 files / 2000 lines`), and the `review:exception` + `## Exception Reason` procedure.
