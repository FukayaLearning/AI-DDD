---
id: ISS-0009-FEATURE
status: ready
category: QUAL
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/9
title: Determine the base branch and build initialization hearing and merge method into the product
title_ja: ベースブランチを確定し、初期化時のヒアリングとマージ方式を製品に組み込む
---

# ISS-0009-FEATURE: Determine the base branch and build initialization hearing and merge method into the product

## 要求

AI-DDD をリポジトリに適用するとき、最初にベースブランチを確認してほしい。レビューの差し込み先が一意に決まるようにしたい。

## 課題

- `FukayaLearning/AI-DDD` の `default_branch` が `feat/strengthen-ddd-model-integrity`（feature ブランチ）で、`master` より 1 コミット遅れている。master がベースブランチという前提と GitHub の設定が食い違っている。
- `master` に branch protection がなく、承認必須も直接 push 禁止も機械的に効いていない。
- ベースブランチがプロジェクト設定に記録されていない。

## 実測で確定したコミット方式と author / committer の意味

| マージ方式 | author | committer | 実行者は追えるか |
| :-- | :-- | :-- | :-- |
| マージコミット | マージを実行した者 | `web-flow` | 追える |
| スクワッシュ | プルリクエスト作成者 | `web-flow` | 追えない |

PR #3 / #4 はマージコミット方式で、author = `FukayaTakashi` = `merged_by`。整合している。

## 期待する姿

- `ai-ddd init` 時にベースブランチをヒアリングし、プロジェクト設定に記録する。未指定時の既定値と、Git 管理下でない場合の扱いを定義する。
- マージコミット方式を推奨方式として明示する（スクワッシュにすると合意者＝マージ実行者が履歴から消えるため）。
- ベースブランチ名を成果物・レビュー記録・プルリクエスト記述で一貫して参照できるようにする。

## 本リポジトリ側で必要な是正

（2026-12-02 時点の推奨決定。実装時に見直す。）

- [x] GitHub の `default_branch` を `master` に戻す: 確認済み（2026-12-02 時点で `master`）
- [x] branch protection: **推奨** master に必須ステータスチェック（PR pre-review sync）と force push / 削除禁止を設定し、単独運用のため承認必須は置かない。squash / rebase merge は無効化し、merge commit のみ許可する。

## 未決

（2026-12-02 時点の推奨決定。実装時に見直す。）

- [x] `squash_merge_commit_message`: **推奨 A**（`COMMIT_MESSAGES` のまま。squash 自体を非推奨にし、merge commit 方式を推奨）
- [x] マージコミットメッセージの最小情報: **推奨 B/C**（件名は GitHub 既定のまま短くし、本文先頭に `Issue: ISS-...` と `Change: ...` を置く）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/9
- 合意日: 2026-11-30
