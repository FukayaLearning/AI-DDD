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

## 決定事項（推奨）
- 検査対象は英語マスターの spec.md のみとし、翻訳は対象外にする（訳語の揺れを避けるため）。
- 既存 specs の漏洩は一括修正せず、変更時に段階適用する。
- 誤検出は `ai-ddd.config.json` の `leakage.allow` で除外する。

## 未決
- [ ] 検出パターンの初期セットと、ドメイン語彙（例: `Order`）を誤検出しないための除外規則
- [ ] 日本語訳（`spec.ja.md`）も検査対象にするか
- [ ] 既存 specs の漏洩をどう扱うか（段階適用 / 一括修正）

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
