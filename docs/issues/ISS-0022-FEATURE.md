---
id: ISS-0022-FEATURE
status: ready
category: TOOL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/22
title: Check issue status against undecided parameters and archived changes
title_ja: 課題 status・パラメーター・変更 archive の整合を検査する
---

# ISS-0022-FEATURE: 課題 status・パラメーター・変更 archive の整合を検査する

## 要求
`ready` の課題に決定前のパラメーターが残っていないこと、`proposed`/`review` の変更が archive 済みでないこと、`done` の変更が archive 済みであることを機械で確認したい。

## 課題
- 現行 `ai-ddd roadmap --check` は front-matter の値域と change の存在だけを見る。
- ISS-0010 は `proposed` だが変更は archive 済み、ISS-0015/0017 は `review` だが archive 済み。機械では検出できない。
- ISS-0005〜0012 は `ready` だがパラメーターチェックボックスが残っている。
- 着手可能と表示された課題が実は決定前のパラメーターを抱えていると、提案・実装のやり直しが発生する。

## 期待する姿
- `ai-ddd roadmap --check` に以下を追加する:
  - `status: ready` の課題本文に `パラメーター` セクションの未チェック項目（`- [ ]`）が残っていないこと。
  - `status: proposed` / `review` の `change` が active（archive でない）であること。
  - `status: done` の `change` が archive 済みであること。
- 違反は終了コード 1 で、ファイル・項目・期待状態を報告する。
- `--json` で機械可読な結果を返す。

## パラメーター

* [ ] 1. `ready` 以外（`hold` など）の決定前パラメーターの扱い
  * [ ] 選択肢A: `ready` のみ検査する(推奨:着手可能と表示する課題だけを対象にし、検査の意図を明確にできるため)
  * [ ] 選択肢B: すべての status で決定前パラメーターを検査する(備考:検討中の課題まで失敗し、運用が回らない)
* [ ] 2. `change` が空の `done` を許容するか（文書のみの課題）
  * [ ] 選択肢A: 許容する(推奨:文書のみの課題を完了にでき、不要な変更を強制しないため)
  * [ ] 選択肢B: 許容しない(備考:文書のみの課題にダミー変更が必要になる)
* [ ] 3. 既存課題の stale status を今回の移行でどう扱うか（手動修正 / 祖父条項）
  * [ ] 選択肢A: 手動で修正する(推奨:一度だけの移行で、機械的な祖父条項を持ち込まないため)
  * [ ] 選択肢B: 祖父条項を設ける(備考:stale status が残り、検査の信頼性が下がる)
  * [ ] 選択肢C: 検査を導入しない(備考:stale status を検出できない)

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
