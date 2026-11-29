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

- [ ] 記録場所: 変更ディレクトリの `evidence/` 配下か、`docs/reviews/` のような永続文書か
- [ ] 記録フォーマット（指摘 ID、指摘者、指摘元チャット、指摘内容、対応コミット、クローズ PR）
- [ ] 指摘のクローズをどう機械検証するか
- [ ] 対話中の指摘を対話中にファイルへ書き出すタイミングをどう決めるか

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/8
- 合意日: 2026-11-30
