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

## 未決

（2026-12-02 時点の推奨決定。実装時に見直す。）

- [x] 記録場所: **推奨 C**（変更中は `evidence/`、archive 後 PR は `docs/reviews/<change>.md`）
- [x] 記録フォーマット: **推奨 B**（front-matter＋表。`RV-<change>-NNN`、指摘元、指摘者、内容、status、addressed_by、closed_by）
- [x] 指摘のクローズ検証: **推奨 A+B**（open 残りと `addressed_by` の commit 存在を検査。GitHub API は補助）
- [x] 書き出しタイミング: **推奨 A**（指摘受領時に即時追記し、修正コミットに載せる）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/8
- 合意日: 2026-11-30
