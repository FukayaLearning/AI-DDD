# Tasks

## Implementation

- [ ] 1.1 Extend `src/evidence.js` with `parseEvidenceReadme`, `isExcludedFromStaleness`, Git ancestor/freshness checks, required active-change `evidence/index.md`, `generateEvidenceIndex`, and opt-in `reproduce`
- [ ] 1.2 Wire `--index` and `--reproduce` in `src/cli.js` `evidence` command

## Verification

- [ ] 2.1 Update and extend `tests/evidence.test.mjs` (index fixtures, missing index, stale commit, modified file, exclusions, `Allow-Modified:`, `--index`, `--reproduce`, archived grandfathering)
- [ ] 2.2 Generate `evidence/index.md` for all 9 earlier active changes and add minimal `Allow-Modified:` entries for shared files modified by subsequent EPIC changes so `evidence --check` passes for all 9
- [ ] 2.3 [verify] Capture verification evidence under `evidence/2.3/` (without calling `--reproduce` recursively), generate `evidence/index.md`, and confirm `evidence --check` across all 10 active changes plus `--reproduce` on this change
