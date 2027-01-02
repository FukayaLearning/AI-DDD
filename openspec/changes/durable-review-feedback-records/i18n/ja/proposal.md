<!-- ai-ddd-translation: source=../../proposal.md sha256=8d9651b3f14deb58a4c1726901b4ca0f9d90935fe8e8af9ce87dd220b8cf1023 locale=ja -->

# 提案

Issue: ISS-0008-CHORE

## 背景

チャットや GitHub PR コメントのみに残ったレビュー指摘は編集・削除されうるため、リポジトリからの証跡再現ができない。複数エージェントの並行レビューで単一ファイルに追記するとマージコンフリクトも発生する。コンフリクトのない 1 指摘 1 ファイル保存、観点別進捗管理、`RV-<change>-NNN` への統合、およびクローズ状態の機械検査が必要である。

## 変更内容

- `src/reviews.js` を作成し、`scope: "change"`（`openspec/changes/<change>/evidence/reviews/`）と `scope: "persistent"`（`docs/reviews/<change>/`）の両方を支援する。
  - コメント ID（接続時は GitHub PR レビューコメント ID）をキーとした `findings/<comment-id>.md` の 1 指摘 1 ファイル保存。
  - `perspectives/<perspective>.json` による観点別進捗追跡。
  - 統合後の `RV-<change>-NNN` 記録（`feedback.md` と `deleteGithubCommentIds` を含む `consolidation.json`）。
  - `updateFindingResolution` および `checkReviews`（`guide.md` のみのディレクトリはスキップ）。
- `src/cli.js` に `ai-ddd review <finding|perspective|consolidate|resolve|check>` を追加し、`src/verifier.js` の `docs` / `ddd` 両プロファイルから `checkReviews` を呼び出す。
- `tests/reviews.test.mjs` を追加して `tests/run-all.mjs` に登録し、検証証跡（マイルストーンのフルテスト含む）を記録する。

## 機能

### 新規機能

- `review-feedback`: コンフリクトのない 1 指摘 1 ファイル保存、観点別進捗追跡、`deleteGithubCommentIds` 付き `RV-<change>-NNN` 統合、解決更新、および機械的コミット検証。

### 変更機能

- `cli-installer`: `ai-ddd review` サブコマンド登録および `checkReviews` のベリファイア統合。

## 影響範囲

- 新規モジュール: `src/reviews.js`、`tests/reviews.test.mjs`。
- 変更モジュール: `src/cli.js`、`src/verifier.js`、`tests/run-all.mjs`。
- 非破壊: レビュー指摘ディレクトリがないリポジトリはクリーンにスキップされる。
