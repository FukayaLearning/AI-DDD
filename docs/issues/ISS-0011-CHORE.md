---
id: ISS-0011-CHORE
status: ready
category: LOC
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/11
title: Add Japanese versions of the root openspec/specs
title_ja: ルートの openspec/specs に日本語版を持たせる
---

# ISS-0011-CHORE: Add Japanese versions of the root openspec/specs

## 要求

仕様書を英語マスターに保ちつつ、利用者言語の版も作ってほしい。母国語で読めないとレビュー工数が上がる。

## 課題

- `examples/*/openspec/specs/ordering/order-management/spec.ja.md` と `examples/*/docs/**/*.ja.md` は存在するが、このリポジトリ自身の `openspec/specs/**` に日本語版は 1 つもない（8 仕様すべて英語と日本語が混在した単一ファイル）。
- `openspec/specs/localization/spec.md` で翻訳機構は仕様化済みであり、かつ `reference-examples` 仕様はサンプルの日本語化を要求している。つまり方針はあるのに、当リポジトリ自身に適用されていない。
- 翻訳を AI に任せると、環境や AI ごとに訳が変わり再現性が失われる。

## 期待する姿

- `openspec/specs/<capability>/spec.ja.md` を生成し、`ai-ddd i18n stamp` で翻訳元の SHA-256 を刻印する。既存の翻訳機構をそのままルートに適用する。
- 翻訳の陳腐化を `ai-ddd verify` で検出できる状態にする。
- 翻訳を AI 解釈に依存させない方策を決める。

## パラメーター

* [ ] 1. ルート `AGENTS.md` / `CLAUDE.md` / `README.md` も日本語版の対象に含めるか
  * [ ] 選択肢A: `README.ja.md` のみを対象にする(推奨:AGENTS/CLAUDE は AI 向けで英語が安定し、翻訳の二重管理と意味のドリフトを避けられるため)
  * [ ] 選択肢B: README＋AGENTS/CLAUDE を対象にする(備考:AI 指示の翻訳が二重管理になり、意味のドリフトが起きうる)
  * [ ] 選択肢C: すべて英語のままにする(備考:日本語話者のレビュー負荷が下がらない)
* [ ] 2. 再現性を担保する方策: 英日対応表を固定して人間がレビューするか、訳語集を先に決め翻訳を機械的に制約するか
  * [ ] 選択肢A: 訳語集を固定し、翻訳時に用語を機械検査する(推奨:訳語の揺れを機械で落とせるため)
  * [ ] 選択肢B: 英日対応表を人間がレビューする(備考:A と併用可能。意味の妥当性は人間に残す)
  * [ ] 選択肢C: AI に任せてハッシュのみ刻印する(備考:訳の再現性が保証されず、ハッシュは陳腐化しか検出できない)
* [ ] 3. `ai-ddd verify` をこのリポジトリ自身に対して実行できるようにするか（セルフ検査）
  * [ ] 選択肢A: すべての `verify` を実行する(備考:ルートは 4 層構造ではないため誤検出する)
  * [ ] 選択肢B: セルフ検査をしない(備考:翻訳の陳腐化を検出できない)
  * [ ] 選択肢C: profile を限定して docs/i18n/roadmap のみ検査する(推奨:ルートでも再現性を検査でき、誤検出を避けられるため)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/11
- 合意日: 2026-11-30
