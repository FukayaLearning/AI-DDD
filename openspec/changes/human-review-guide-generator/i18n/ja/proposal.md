<!-- ai-ddd-translation: source=../../proposal.md sha256=0f713a47bc8c0597c1489ffcc03332cf44efaaa705cc3ee28255f21813083b38 locale=ja -->

# 提案

Issue: ISS-0018-FEATURE

## 背景

変更後やアーカイブ後の PR をレビューする人間は、意図・読む順番・要求とファイルの対応・CI 検査済み項目と人間確認項目を毎回手動で再構成している。`docs/reviews/<change>/guide.md` を明示コマンドで生成する機能と更新された PR テンプレートにより、PR 本文を肥大化させずレビュー負荷を下げられる。

## 変更内容

- `src/reviews.js` に `generateReviewGuide({ targetDir, change, base, write })` を追加し、アクティブ変更およびアーカイブ済み変更の双方から `docs/reviews/<change>/guide.md` を出力する（壊れた相対リンクを防ぎ、GitHub への自動投稿は行わない）。
- `src/cli.js` に `ai-ddd review --write --change <name>` と `ai-ddd review guide --change <name>` を追加する（併せてトップレベル `ai-ddd review --help` を修正）。
- 既存の `.github/pull_request_template.md` を更新し、`Issue`、`Change`、`Base Branch`、`Mode`、`Review-Unit`、`guide.md` / `evidence/index.md` 参照、読む順番、人間向けチェックリストを追加する。
- `tests/reviews.test.mjs` を拡張し、検証証跡を記録する。

## 機能

### 新規機能

- `review-guide`: CI 委任の機械検査と人間レビュー項目を分離した永続レビューガイド `docs/reviews/<change>/guide.md` の明示的生成。

### 変更機能

- `pre-review-sync`: `.github/pull_request_template.md` でのレビューガイド、証跡インデックス、読む順番、`Mode`/`Review-Unit`、人間向けチェックリストの案内。

## 影響範囲

- 変更モジュール: `src/reviews.js`、`src/cli.js`、`.github/pull_request_template.md`、`tests/reviews.test.mjs`。
- 非破壊の追加変更。
