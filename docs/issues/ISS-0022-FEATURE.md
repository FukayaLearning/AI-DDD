---
id: ISS-0022-FEATURE
status: ready
category: TOOL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/22
title: Check issue status against open decisions and archived changes
title_ja: 課題 status・未決・変更 archive の整合を検査する
---

# ISS-0022-FEATURE: 課題 status・未決・変更 archive の整合を検査する

## 要求
`ready` の課題に未決が残っていないこと、`proposed`/`review` の変更が archive 済みでないこと、`done` の変更が archive 済みであることを機械で確認したい。

## 課題
- 現行 `ai-ddd roadmap --check` は front-matter の値域と change の存在だけを見る。
- ISS-0010 は `proposed` だが変更は archive 済み、ISS-0015/0017 は `review` だが archive 済み。機械では検出できない。
- ISS-0005〜0012 は `ready` だが未決チェックボックスが残っている。
- 着手可能と表示された課題が実は未決を抱えていると、提案・実装のやり直しが発生する。

## 期待する姿
- `ai-ddd roadmap --check` に以下を追加する:
  - `status: ready` の課題本文に `未決` セクションの未チェック項目（`- [ ]`）が残っていないこと。
  - `status: proposed` / `review` の `change` が active（archive でない）であること。
  - `status: done` の `change` が archive 済みであること。
- 違反は終了コード 1 で、ファイル・項目・期待状態を報告する。
- `--json` で機械可読な結果を返す。

## 決定事項（推奨）
- `ready` の未決検査は本文の `## 未決` セクションのみを対象にし、他のチェックリストは対象外にする。
- `change` が空の `done` は、文書のみの課題として許容する。
- 既存課題の stale status は手動で修正し、祖父条項は設けない。

## 未決
- [ ] `ready` 以外（`hold` など）の未決の扱い
- [ ] `change` が空の `done` を許容するか（文書のみの課題）
- [ ] 既存課題の stale status を今回の移行でどう扱うか（手動修正 / 祖父条項）

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
