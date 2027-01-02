# Design

## Approach

1. **`src/evidence.js`**:
   - `parseEvidenceReadme(content)`: supports single-line (`Files: a.js, b.js`) and multi-line bullet (`- Files:\n  - \`a.js\``) lists for `Task:`, `Commit:`, `Files:`, `Result:`, and `Allow-Modified:`; extracts first 7–40 hex SHA from `Commit:`.
   - `isExcludedFromStaleness(relPath)`: excludes `openspec/changes/*/evidence/**`, `openspec/changes/archive/**`, locale siblings (`*.<locale>.md`), `/i18n/`, `docs/roadmap*.md`, `openspec/changes/*/tasks.md`, `docs/loops/**`, and `docs/issues/*.md`.
   - `verifyEvidence(targetDir, { change, reproduce = false })`:
     - Runs Git checks (`merge-base --is-ancestor`, `diff --name-only <commit>..HEAD`, `diff --name-only HEAD`) only when inside a Git repo.
     - Requires `evidence/index.md` on active changes with `>= 1` completed `[verify]` task, verifying the 5-column header and presence of every completed `[verify]` task ID.
     - Under `reproduce: true`, checks optional toolchains referenced by `check.sh` via `inspectToolchains`; logs skip reason if missing, else runs `sh <check.sh>` from repo root and verifies exit code matches `EXIT_CODE=<n>`.
   - `generateEvidenceIndex(targetDir, changeName, { write = true })`: renders `| Task | Commit | Files | Evidence path | Result |` linking `[./<taskId>/README.md](./<taskId>/README.md)`.
2. **`src/cli.js`**:
   - Add boolean flags `--index` and `--reproduce` to `parseFlags`, update help text, and route inside `if (command === "evidence")`.
3. **EPIC Retrofit**:
   - Generate `evidence/index.md` for all 9 earlier active changes and record minimal exact `Allow-Modified:` lines for shared files changed by later EPIC issues so `ai-ddd evidence --check --target .` passes across all 10 active changes.
