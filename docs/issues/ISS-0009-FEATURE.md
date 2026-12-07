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

* [ ] GitHub の `default_branch` を `master` に戻す
  * [ ] 現状: 2026-12-02 時点で `master`（確認済み）
  * [ ] 選択肢A: `master` を維持する(推奨:ベースブランチの前提と GitHub の設定が一致するため)
  * [ ] 選択肢B: 別のブランチをベースにする(備考:既存の前提と成果物の参照を変更する必要がある)
* [ ] branch protection を設定するか否かを決定する（運用が単独承認のため、承認必須を実際に強制できるかは要議論）
  * [ ] 選択肢A: 承認必須を強制する(備考:単独運用では承認者が足りず、運用が回らない)
  * [ ] 選択肢B: 必須ステータスチェックと force push / 削除禁止のみ設定する(推奨:単独運用でも回り、合意ゲートはマージ 1 点という方針と整合するため)
  * [ ] 選択肢C: 設定しない(備考:直接 push や削除を機械的に防げない)

## パラメーター

* [ ] 1. `squash_merge_commit_message` を `PR_BODY` にするか。レビュー支援のために PR 本文へ記述量が増えているため、マージコミットメッセージが煩雑化する懸念があり、現状 `COMMIT_MESSAGES` のままが妥当ではないか
  * [ ] 選択肢A: `COMMIT_MESSAGES` のままにする(推奨:PR 本文は長く、履歴を汚すため。squash 自体を非推奨にし merge commit を推奨)
  * [ ] 選択肢B: `PR_BODY` にする(備考:PR 本文の記述量がマージコミットに載り、履歴が煩雑になる)
  * [ ] 選択肢C: `PR_TITLE` にする(備考:本文の情報が失われる)
* [ ] 2. マージコミットメッセージに載せる最小限の情報（課題ID / PR 番号）をどう決めるか
  * [ ] 選択肢A: GitHub 既定のみにする(備考:課題ID/変更名を履歴から辿れない)
  * [ ] 選択肢B: 件名に `ISS-...` と `Change:` を追加する(推奨:履歴から課題と変更を辿れるため)
  * [ ] 選択肢C: 本文に `Issue:` / `Change:` / PR 番号を追加する(備考:情報量は多いが、履歴の 1 行目では辿れない)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/9
- 合意日: 2026-11-30
