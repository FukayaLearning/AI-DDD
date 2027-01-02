# Design

## Context
See [proposal.md](./proposal.md) and `ISS-0057-FEATURE`. Preserves human decision `ISS-0057#1` (Option B: GitFlow-style `develop` -> `release` -> `<baseBranch>`) and `ISS-0057#3` (Option A: `release` is the final human review unit).

## Decisions
1. **Extended `git` config in `src/config.js`**:
   - `branchStrategy`: `"gitflow"` (default)
   - `integrationBranch`: `"develop"`
   - `batchBranchPatterns`: `["epic/*", "release/*"]`
   - `finalReviewUnit`: `"release"`
   - `postMergeFollowupMerge`: `{ HITL: "human", HOTL: "human", HOOTL: "auto" }`
   - `hootlMergePolicy`: `{ enabled: false, requireStrictCi: true, auditLogPath: "docs/loops/audit.jsonl" }`
2. **Glob pattern matching in `src/pr-scope.js`**: `matchesBranchPattern(branchName, patterns)` converts `*` to `.*` safely (escaping regex metacharacters) and anchors full match.
3. **Batch marker extraction**: `extractBatchMetadataFromPrBody(body)` parses `Mode: HITL|HOTL|HOOTL` and `Review-Unit: <unit>` (ignoring HTML comments). Exemption requires `matchesBranchPattern(headBranch, patterns)` AND (`batchLabel === true` OR (`mode` is `HOTL`/`HOOTL` AND `reviewUnit` is non-empty)).
4. **Follow-up exemption**: `headBranch.startsWith("chore/close-issue-")` AND `changes.every(c => c.startsWith("archive/"))`.
5. **Mode-aware `post-merge.js`**: `detectReviewMode({ prTitle, prBody })` matches `Mode:\s*(HITL|HOTL|HOOTL)` (default `"HITL"`). `closeMergedPr` reads `config.git.postMergeFollowupMerge` to return `reviewMode` and `followupMergePolicy`.
6. **Workflows**: `pr-check.yml` passes `--head "${{ github.head_ref }}"` and `--batch-label` if labeled `loop:batch` or `batch:hotl`. `post-merge-close.yml` reads `followupMergePolicy` and runs `gh pr merge` only when `"auto"`.
