---
id: ISS-0021-FEATURE
status: ready
category: QUAL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/21
title: Mechanically detect implementation leakage in specifications
title_ja: 仕様の実装漏洩を機械検査する
---

# ISS-0021-FEATURE: 仕様の実装漏洩を機械検査する

## 要求
仕様がドメイン語彙だけで書かれ、内部クラス名・エラーコード・フレームワーク名・SQL/HTTP 詳細を含まないことを、レビュー前に機械で確認したい。

## 課題
- `ddd-schema` 仕様とテンプレートは漏洩禁止を要求するが、`ai-ddd verify` に検査がない。
- レビュー担当が全仕様を読んで漏洩を探している。
- 漏洩はドメイン語彙の一貫性を壊し、UL とコードの対応を曖昧にする。

## 期待する姿
- `ai-ddd verify` に leakage 検査を追加する。
- 検出対象の例: CamelCase の内部クラス名、`ERR_*` / `E_*` エラーコード、`Controller` / `Repository` / `Mapper` / `Gateway` / `DTO`、`SELECT` / `INSERT` / `HTTP` / `JSON` / `Playwright` / `React` などの技術名。
- プロジェクト設定で allowlist / denylist / 誤検出除外を設定できる。
- 仕様ファイル（`openspec/specs/**/spec.md`、変更内 `specs/**`）のみを対象にし、design.md は対象外。
- 失敗時はファイル・行・検出語を報告する。

## パラメーター

* [ ] 1. 検出パターンの初期セットと、ドメイン語彙（例: `Order`）を誤検出しないための除外規則
  * [ ] 選択肢A: 固定パターンのみ(備考:プロジェクト固有のドメイン語を誤検出する)
  * [ ] 選択肢B: 固定パターン＋設定の allowlist/denylist(推奨:誤検出をプロジェクト側で除外でき、段階導入しやすいため)
  * [ ] 選択肢C: LLM で判定する(備考:非決定的で再現性を損なう)
* [ ] 2. 日本語訳（`spec.ja.md`）も検査対象にするか
  * [ ] 選択肢A: 英語マスターのみを対象にする(推奨:訳語の揺れを避け、検査を決定論的に保てるため)
  * [ ] 選択肢B: 翻訳も検査する(備考:訳語の揺れで誤検出が増える)
* [ ] 3. 既存 specs の漏洩をどう扱うか（段階適用 / 一括修正）
  * [ ] 選択肢A: 一括修正する(備考:大きな chore PR になり、レビュー負荷が一時的に上がる)
  * [ ] 選択肢B: 変更時に段階適用する(推奨:変更のレビューと同時に修正でき、負荷を分散できるため)
  * [ ] 選択肢C: 検査を導入しない(備考:漏洩が残る)

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
