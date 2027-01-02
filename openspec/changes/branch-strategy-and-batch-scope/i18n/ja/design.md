<!-- ai-ddd-translation: source=../../design.md sha256=fe45a5799eb12052e977b5e023d733f07a4ffaa749c76c822d9ecfd4d407add0 locale=ja -->

# Design

[proposal.md](./proposal.md) と `ISS-0057-FEATURE` を参照。`ISS-0057#1` Option B（GitFlow `develop` -> `release`）および `#3` Option A（`release` が最終人間レビュー単位）を保持する。

1. `src/config.js` の `git` セクションに `branchStrategy`, `integrationBranch`, `batchBranchPatterns`, `finalReviewUnit`, `postMergeFollowupMerge`, `hootlMergePolicy` を追加する。
2. `src/pr-scope.js` に `matchesBranchPattern` と `extractBatchMetadataFromPrBody` を追加し、許可リスト＋明示ラベル/マーカー条件のバッチ例外および `chore/close-issue-*` 複数アーカイブ例外を実装する。
3. `src/post-merge.js` に `detectReviewMode` と `followupMergePolicy` を追加し、`.github/workflows/post-merge-close.yml` / `pr-check.yml` を更新する。
