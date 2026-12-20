<!-- ai-ddd-translation: source=../../proposal.md sha256=958cf90956f816ffc863f2b565bb75601481ed6ebe98b0e106c6c7afb6bc8134 locale=ja -->

# 提案
Issue: ISS-0025-FEATURE

## 理由
「1 PR = 1 変更」はリポジトリ方針だが、複数の OpenSpec 変更に触れる PR やレビュー負荷閾値（ファイル数・行数）を超える PR を CI で機械検出できていない。

## 変更内容
- `src/pr-scope.js` を追加し、ローカルの `git diff` を用いて `analyzePrScope` を実装する（ISS-0025-FEATURE#3 選択肢A）。
- `review:exception` ラベルと理由の双方がない限り、2 つ以上の active/archive 済み OpenSpec 変更を含む PR を失敗させる（ISS-0025-FEATURE#2 選択肢B）。
- 変更ファイル数が `50` または追加・削除行数の合計が `2000` を超えた場合に警告する（ISS-0025-FEATURE#1 選択肢A）。
- `src/cli.js` に CLI サブコマンド `ai-ddd pr-scope` を追加する。
- `tests/pr-scope.test.mjs` を追加し、`tests/run-all.mjs` に組み込む。

## 影響範囲
- `src/pr-scope.js`（新規）
- `src/cli.js`
- `tests/pr-scope.test.mjs`（新規）、`tests/run-all.mjs`
- `docs/issues/ISS-0025-FEATURE.md`、`docs/issues/ISS-0025-FEATURE.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- 決定済みパラメーター:
  - ISS-0025-FEATURE#1: 選択肢A（50 files / 2000 lines）
  - ISS-0025-FEATURE#2: 選択肢B（PR 本文に理由を記載し、`review:exception` ラベルで許可する）
  - ISS-0025-FEATURE#3: 選択肢A（ローカルの `git diff` で判定する）
