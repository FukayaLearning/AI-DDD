---
id: ISS-0019-FEATURE
status: ready
category: TOOL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/19
title: Extend the pre-review CI gate with artifact completeness checks
title_ja: レビュー前 CI ゲートに成果物完全性検査を追加する
---

# ISS-0019-FEATURE: レビュー前 CI ゲートに成果物完全性検査を追加する

## 要求
人間が確認する前に、機械で落とせる不備をすべて CI で落としたい。

## 課題
- 現行 CI は roadmap/base 同期、`npm test`、`npm run verify:examples` のみ。
- `ai-ddd evidence --check`（[verify] 証跡の存在・ラベル）が CI にない。
- `openspec validate --strict` が CI にない。
- i18n の陳腐化（`ai-ddd verify` の翻訳検査）がルートに対して実行されていない。
- docs の相対リンク切れ、AGENTS.md と CLAUDE.md の同期、traceability matrix の鮮度が未検査。
- これらの不備は人間レビューで初めて見つかることがある。

## 期待する姿
- `.github/workflows/pr-check.yml` に以下を追加する:
  - `ai-ddd evidence --check --target .`（active change がある場合）
  - `openspec validate --strict`（active change がある場合）
  - `ai-ddd trace --check`（examples は `verify` に含まれるが、matrix 鮮度を明示）
  - i18n 陳腐化検査（ルートの翻訳がある場合）
  - docs リンク検査
  - `diff AGENTS.md CLAUDE.md`（同期）
- 失敗時はファイルと行を報告する。
- ルートは `spec-driven` で 4 層構造ではないため、`verify --profile docs` など対象を限定する。

## 決定事項（推奨）
- ルート用の検査 profile を設け、source 構造検査を除いて docs / i18n / roadmap / evidence を検査する。
- evidence --check は active change がない PR ではスキップし、その旨をログに出す。
- docs リンク検査は README / docs / openspec specs / examples を対象にする。

## 未決
- [ ] ルート用 profile の設計（全 verify か、docs/i18n/roadmap のみか）
- [ ] evidence --check を active change がない PR でどう扱うか
- [ ] docs リンク検査の対象範囲

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
