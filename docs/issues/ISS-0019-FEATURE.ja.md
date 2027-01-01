<!-- ai-ddd-translation: source=ISS-0019-FEATURE.md sha256=eb3f9442f9b18f6a71d7314c3bd1263e393660f6db79c6e8394fcf4aad6ed6f2 locale=ja -->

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

## パラメーター

* [x] 1. ルート用 profile の設計: 選択肢B（docs/i18n/roadmap/evidence に限定した profile）
  * [ ] 選択肢A: 全 `verify` を実行する(備考:ルートは 4 層構造ではないため誤検出する)
  * [x] 選択肢B: docs/i18n/roadmap/evidence に限定した profile を設ける(推奨:誤検出を避け、レビュー前ゲートとして機能するため)
  * [ ] 選択肢C: profile を設けず個別コマンドを並べる(備考:CI の保守が煩雑になる)
* [x] 2. `evidence --check` を active change がない PR でどう扱うか: 選択肢B（スキップしてログ出力）
  * [ ] 選択肢A: 常に実行し、失敗させる(備考:変更がない PR で不要な失敗になる)
  * [x] 選択肢B: active change がない場合はスキップし、ログに出す(推奨:不要な失敗を避け、実行有無を可視化できるため)
  * [ ] 選択肢C: 常にスキップする(備考:証跡の欠落を見逃す)
* [x] 3. docs リンク検査の対象範囲: 選択肢B（README / docs / openspec specs / examples）
  * [ ] 選択肢A: README のみ(備考:docs/specs のリンク切れを見逃す)
  * [x] 選択肢B: README / docs / openspec specs / examples(推奨:レビューで参照する文書全体を検査できるため)
  * [ ] 選択肢C: docs のみ(備考:README と specs を見逃す)

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
