---
id: ISS-0015-FEATURE
status: done
category: TOOL
agreed: 2026-12-01
change: pre-review-sync
source: https://github.com/FukayaLearning/AI-DDD/issues/15
title: Pre-review base sync and generated roadmap check
title_ja: レビュー前に base ブランチを取り込み、生成 roadmap を再生成・検査する仕組み
---

# ISS-0015-FEATURE: Pre-review base sync and generated roadmap check

## 要求

レビュー依頼を出す前に、base ブランチの最新変更を取り込み、生成 roadmap の競合を解消・再生成・再検査する仕組みがほしい。一過性の手作業ではなく、機械的に落ちる形で担保したい。

## 課題

- PR #14 のレビューで、base ブランチの取り込みと生成 roadmap の競合解消を手作業で依頼した。
- `docs/roadmap.md` / `docs/roadmap.ja.md` は `docs/issues/` から生成されるため、base 側の更新で競合しうる。
- CI / 自動検査がなく、レビュー前の同期が AI や人間の判断に依存している。

## 期待する姿

- `ai-ddd roadmap --check --base <ref>` を追加する。
- PR 時に base の取り込みと roadmap 再生成・検査を自動実行する GitHub Actions ワークフローを追加する。
- 同期漏れ・生成物の陳腐化がある PR は機械的に失敗させる。
- ワークフロー/スキルに「レビュー前に base を取り込む」手順を組み込む。

## パラメーター

- [x] 1. base の取り込み: CI は失敗させ、人間が取り込む（自動 merge/push はしない）
- [x] 2. `--base` は `roadmap --check` に追加する
- [x] 3. 組み込み先: リポジトリ文書 + GitHub Actions の CI ゲート（`ship` はハーネス側）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/15
- 合意日: 2026-12-01
