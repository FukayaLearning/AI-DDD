# Tasks

## 1. Config, PR Scope & Post-Merge Logic

- [x] 1.1 Extend `src/config.js` and root `ai-ddd.config.json` with `branchStrategy`, `integrationBranch`, `batchBranchPatterns`, `finalReviewUnit`, `postMergeFollowupMerge`, and `hootlMergePolicy` validation and defaults
- [x] 1.2 Extend `src/pr-scope.js` and `src/cli.js` with `matchesBranchPattern`, `extractBatchMetadataFromPrBody`, `--head`, `--batch-label`, batch branch exemption, informational batch size summary, and `chore/close-issue-*` multi-archive exemption
- [ ] 1.3 Extend `src/post-merge.js` with `detectReviewMode` and mode-aware `reviewMode` / `followupMergePolicy`, and update `.github/workflows/pr-check.yml` and `.github/workflows/post-merge-close.yml`

## 2. Docs & Loop Skills Sync

- [ ] 2.1 Update `docs/git-policy.md` (+ stamped `.ja.md`) and `skills/loop-hotl/SKILL.md` / `skills/loop-hootl/SKILL.md` (synced to root + all 4 examples) with GitFlow `develop` -> `release`, per-feature `openspec sync`, and HOOTL merge authority policy; verify `node scripts/check-drift.mjs` exits 0

## 3. Tests & Verification

- [ ] 3.1 Extend `tests/pr-scope.test.mjs` and `tests/post-merge.test.mjs` covering batch allowlist + marker/label, size summary, `chore/close-issue-*` multi-archive rules, and mode-aware follow-up merge policy
- [ ] 3.2 [verify] Run `node tests/pr-scope.test.mjs`, `node tests/post-merge.test.mjs`, `node tests/git-policy.test.mjs`, `npm run verify:examples`, `node bin/ai-ddd.js verify --target .`, `node bin/ai-ddd.js roadmap --check --target .`, and `openspec validate branch-strategy-and-batch-scope --strict`, capturing evidence under `openspec/changes/branch-strategy-and-batch-scope/evidence/3.2/`
