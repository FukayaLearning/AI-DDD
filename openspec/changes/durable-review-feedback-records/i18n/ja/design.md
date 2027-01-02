<!-- ai-ddd-translation: source=../../design.md sha256=81a2b34119186db5960119b1c4962f2910a77e47403950958560a9e014e98f1e locale=ja -->

# 設計

## アプローチ

`ISS-0008#4` Option D を維持して ISS-0008-CHORE を実装する。

1. **`src/reviews.js`**: `change` / `persistent` 両スコープ、`findings/<comment-id>.md`、`perspectives/<perspective>.json`、`RV-<change>-NNN` 統合（`feedback.md` + `deleteGithubCommentIds` を含む `consolidation.json`）、`updateFindingResolution`、および `guide.md` のみのディレクトリをスキップする `checkReviews` を実装する。
2. **`src/cli.js`**: `ai-ddd review <finding|perspective|consolidate|resolve|check>` を接続する。
3. **`src/verifier.js`**: `docs` / `ddd` 両プロファイルから `checkReviews` を呼び出す。
