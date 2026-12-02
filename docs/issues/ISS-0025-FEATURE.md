---
id: ISS-0025-FEATURE
status: ready
category: QUAL
agreed: 2026-12-03
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/25
title: Check pull request scope and size
title_ja: PR のスコープとサイズを検査する
---

# ISS-0025-FEATURE: PR のスコープとサイズを検査する

## 要求
1 PR = 1 変更を守り、レビュー負荷の上限を機械で可視化したい。

## 課題
- 「1 課題 = 1 要求 = 1 変更」は方針だが、PR が複数の変更や無関係な修正を含んでも CI は検出しない。
- PR #14 は大きな差分で、レビュー担当が本質的な変更と付随変更を切り分ける負荷がある。
- 変更ファイル数・行数の上限がなく、レビュー時間が PR サイズに比例して増える。

## 期待する姿
- PR が 2 つ以上の active/archive 変更を含む場合に CI で失敗する。
- 変更ファイル数・行数の閾値（例: 50 files / 2000 lines）を超えた場合に警告する。
- AGENTS.md / PR テンプレートに「1 PR = 1 変更」と例外手続きを明記する。
- まずは警告から始め、運用が安定したら失敗に切り替える。

## 決定事項（推奨）
- 既定は警告、`--strict` または CI で失敗。
- 閾値はプロジェクト設定 `ai-ddd.config.json` の `review.maxFiles` / `review.maxLines` で変更可能にする。
- 例外は PR 本文に理由を記載し、`review:exception` ラベルで許可する。

## 未決
- [ ] 閾値の初期値（files / lines）
- [ ] 複数変更を含む PR を許容する例外条件
- [ ] GitHub API 依存を避け、ローカルの git diff で判定できるか

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-03
