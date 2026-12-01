---
id: ISS-0018-FEATURE
status: ready
category: TOOL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/18
title: Generate a human review guide and PR body from change artifacts
title_ja: アーカイブ後の PR に人間レビューガイドと PR 本文を自動生成する
---

# ISS-0018-FEATURE: アーカイブ後の PR に人間レビューガイドと PR 本文を自動生成する

## 要求
レビュー担当が、変更の意図・要求と差分の対応・確認観点・読む順序を、変更成果物から一貫した形で得たい。レビューごとに文脈を再構成する負荷をなくしたい。

## 課題
- archive 後の PR には proposal / specs / design / test-plan / tasks / evidence / コード差分 / main specs 同期が含まれるが、読む順序と確認観点が明示されていない。
- PR テンプレートがなく、PR 本文の品質が作成者（AI）ごとにばらつく。
- PR #14 は大きな差分で、どの要求がどのファイルに対応するかを人間が traceability matrix から手作業で突合している。
- 3役ワークフローの独立レビューはあるが、人間レビュー用の観点チェックリストは定義されていない。

## 期待する姿
- `ai-ddd review --write --change <name>` が `openspec/changes/<change>/evidence/review-guide.md`（archive 後は `docs/reviews/<change>/guide.md`）を生成する。
- 内容: Issue / Change、要求・シナリオ一覧、REQ→実装/テストファイルの対応、evidence index へのリンク、推奨読む順序、確認観点チェックリスト（仕様漏洩・UL 一致・テスト妥当性・証跡・翻訳・層依存）、生成物の折りたたみ案内。
- `.github/PULL_REQUEST_TEMPLATE.md` を追加し、Issue / Change / base / レビュー順序 / チェックリスト / evidence へのリンクを必須にする。
- PR 本文を自動生成する場合も、人間が編集できる形にする。

## 決定事項（推奨）
- 出力先は変更ディレクトリの `evidence/review-guide.md` を正とし、archive 後は `docs/reviews/<change>/guide.md` に移す。
- PR 本文は guide の要約とし、詳細は guide へリンクする。
- チェックリストは「仕様漏洩・UL 一致・テスト妥当性・証跡の鮮度・翻訳・層依存・スコープ」の 7 項目。

## 未決
- [ ] 生成タイミング: archive 後 / PR 作成時 / 明示コマンド
- [ ] PR 本文への自動投稿を行うか、ファイル生成に留めるか
- [ ] チェックリストのうち機械検査できる項目（N2/N4）との分担

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
