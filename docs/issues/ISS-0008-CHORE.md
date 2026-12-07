---
id: ISS-0008-CHORE
status: ready
category: QUAL
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/8
title: Record review feedback and agreement evidence in repository files
title_ja: レビュー指摘と合意の証跡をリポジトリ内ファイルに記録する
---

# ISS-0008-CHORE: Record review feedback and agreement evidence in repository files

## 要求

人間がレビューし、指摘し、合意した事実をリポジトリから再現できるようにしたい。会話履歴や GitHub のコメントにしか残らない状態をやめたい。

## 課題

- PR #3 / PR #4 とも reviews 0 件 / review comments 0 件で、指摘が GitHub に残っていない。
- 指摘は直接チャットで行われているため、プルリクエストにもコードにも痕跡がない。
- GitHub の Issue・プルリクエストの指摘・チャットは変更・削除が可能なので、これらに依存すると証跡として機能しない。
- どのコミット方式でも `committer` は `web-flow`（GitHub ボット）になる。実行者を追うには `author` を見る必要がある。

## 期待する姿

- レビュー指摘と、その対応結果をファイルに記録してコミットする。
- 指摘のステータス（指摘 / 対応中 / クローズ）をファイル上で追う。差し戻しは作業の取り消しではなく、後続の変更と修正プルリクエストで前に進ませて閉じる。
- 指摘の未クローズ残りを機械的に検査できるようにする（`ai-ddd verify` の系譜）。

## 関連して採用する方針

- 合意ゲートはベースブランチへのマージ 1 点のみ。proposal / specs の途中段階に機械的な承認ゲートは設けない。
- 単体テスト前の中間成果物はレビュー対象にしない。検証が終わった実物から作った成果物をレビューする。

## パラメーター

* [ ] 1. 記録場所: 変更ディレクトリの `evidence/` 配下か、`docs/reviews/` のような永続文書か
  * [ ] 選択肢A: 変更ディレクトリの `evidence/` 配下に置く(備考:archive 後の PR 指摘を変更ディレクトリに置けず、永続性がない)
  * [ ] 選択肢B: `docs/reviews/` に置く(備考:変更中の自己検証と分離される)
  * [ ] 選択肢C: 両方（変更中は `evidence/`、archive 後 PR は `docs/reviews/`）(推奨:役割を分け、変更中と永続記録の両方を残せるため)
* [ ] 2. 記録フォーマット（指摘 ID、指摘者、指摘元チャット、指摘内容、対応コミット、クローズ PR）
  * [ ] 選択肢A: 自由記述にする(備考:機械検査できず、指摘の追跡が難しい)
  * [ ] 選択肢B: front-matter＋表（`RV-<change>-NNN`、指摘元、指摘者、内容、status、addressed_by、closed_by）にする(推奨:指摘を追跡でき、status/commit/PR を機械検査できるため)
  * [ ] 選択肢C: GitHub コメントのみにする(備考:変更・削除されうるため証跡にならない)
* [ ] 3. 指摘のクローズをどう機械検証するか
  * [ ] 選択肢A: open の残りを検査する(備考:commit の存在を確認できず、対応済みの主張を検証できない)
  * [ ] 選択肢B: open の残りと `addressed_by` の commit 存在を検査する(推奨:リポジトリ内で再現可能な範囲で対応を検証できるため)
  * [ ] 選択肢C: GitHub API で PR のマージまで検査する(備考:API 依存で再現性が下がる。補助として扱う)
* [ ] 4. 対話中の指摘を対話中にファイルへ書き出すタイミングをどう決めるか
  * [ ] 選択肢A: 指摘受領時に即時追記する(推奨:漏れを防ぎ、修正コミットに証跡を載せられるため)
  * [ ] 選択肢B: 対話の最後にまとめて追記する(備考:指摘が失われたり、対応コミットと分離したりする)
  * [ ] 選択肢C: 人間が手動で追記する(備考:記録漏れが起きうる)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/8
- 合意日: 2026-11-30
