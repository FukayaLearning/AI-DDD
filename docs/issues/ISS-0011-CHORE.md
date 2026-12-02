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

## 未決

（2026-12-02 時点の推奨決定。実装時に見直す。）

- [x] 日本語版の対象: **推奨 A**（`README.ja.md` のみ。AGENTS/CLAUDE は AI 向けのため英語のまま）
- [x] 再現性: **推奨 A+B**（訳語集を固定して機械検査し、意味は archive PR の人間レビューで確認）
- [x] セルフ検査: **推奨 C**（ルート用 profile を設け、docs/i18n/roadmap のみ検査）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/11
- 合意日: 2026-11-30
