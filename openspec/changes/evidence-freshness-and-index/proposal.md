# Proposal

Issue: ISS-0020-FEATURE

## Why

`ai-ddd evidence --check` currently verifies only README labels and file presence; it cannot detect stale commits, modified target files, missing `evidence/index.md` summaries, or non-reproducible `check.sh` scripts. Adding freshness checks, index generation, and opt-in reproducibility verification makes change evidence trustworthy for reviewers while grandfathering already-archived changes.

## What Changes

- Extend `src/evidence.js`:
  - `parseEvidenceReadme(content)` supporting both single-line and bulleted `Files:` / `Allow-Modified:` labels and extracting commit SHAs from `Commit:`.
  - `isExcludedFromStaleness(relPath)` excluding evidence directories, archive, locale siblings (`*.<locale>.md`), `i18n/`, `docs/roadmap*.md`, `openspec/changes/*/tasks.md`, `docs/loops/**`, and `docs/issues/*.md`.
  - Git ancestor check (`git merge-base --is-ancestor`) and target-file freshness check (`git diff --name-only <commit>..HEAD` + uncommitted diffs, skipping cleanly outside Git).
  - Required `evidence/index.md` with columns `Task | Commit | Files | Evidence path | Result` covering every completed `[verify]` task on active changes (archived changes grandfathered).
  - `generateEvidenceIndex(targetDir, changeName, { write })` generating `openspec/changes/<change>/evidence/index.md`.
  - Opt-in `reproduce: true` running `check.sh` from repo root, comparing actual exit code against `EXIT_CODE=<n>` in `result.txt`, and skipping cleanly with logged reason when optional toolchains are absent.
- Wire `--index` and `--reproduce` flags into `ai-ddd evidence` in `src/cli.js`.
- Update and extend `tests/evidence.test.mjs`, generate `evidence/index.md` (+ minimal `Allow-Modified:` for shared files touched by later EPIC changes) for all 9 earlier active changes, and capture Task 2.3 evidence + `index.md` for this change.

## Capabilities

### Modified Capabilities

- `change-evidence`: Git freshness checks with exclusions and `Allow-Modified:`, active-change `evidence/index.md` requirement (archived grandfathered), and opt-in `--reproduce`.
- `cli-installer`: `--index` and `--reproduce` flags on `ai-ddd evidence`.

## Impact

- Modified modules: `src/evidence.js`, `src/cli.js`, `tests/evidence.test.mjs`.
- Generated/updated artifacts: `evidence/index.md` across all 10 active changes on `epic/loop-engineering` and minimal `Allow-Modified:` lines on shared files in earlier changes' READMEs.
