---
id: ISS-0023-CHORE
status: ready
category: TOOL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/23
title: Reduce generated-artifact diff noise in pull requests
title_ja: 生成物の差分ノイズを削減する
---

# ISS-0023-CHORE: 生成物の差分ノイズを削減する

## 要求
レビュー担当が生成物の差分に埋もれず、本質的な変更に集中したい。

## 課題
- `docs/roadmap.md`、`docs/roadmap.ja.md`、`docs/traceability/matrix.md`、翻訳ファイルが PR 差分に大量に出る。
- GitHub は生成物を折りたたむ設定がないため、人間が全行をスクロールする必要がある。
- CI は roadmap の再生成 diff を検査済みだが、PR 画面上のノイズは残る。

## 期待する姿
- `.gitattributes` を追加し、生成物に `linguist-generated=true` を設定する。
- 対象: `docs/roadmap.md`、`docs/roadmap.ja.md`、`docs/traceability/matrix.md`、`openspec/specs/**/spec.*.md` の翻訳、`**/*.ja.md` の翻訳（必要に応じて）。
- 生成物の先頭に「do not edit」コメントがあることを確認する（roadmap と matrix は既にある）。
- PR テンプレート（N1）で「生成物は折りたたまれている。差分レビューは元ファイルと CI の再生成検査に委ねる」と明記する。

## 決定事項（推奨）
- roadmap と traceability matrix は生成物として折りたたむ。
- 翻訳ファイルは人間が意味をレビューするため、折りたたまない（または別扱いにする）。
- `.gitattributes` はリポジトリ直下に置く。

## 未決
- [ ] 翻訳ファイルを生成物扱いにするか（人間が翻訳をレビューする場合は折りたたむと見落とす）
- [ ] `linguist-generated` の対象をリポジトリ全体の `.gitattributes` に置くか、`docs/.gitattributes` に置くか

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
