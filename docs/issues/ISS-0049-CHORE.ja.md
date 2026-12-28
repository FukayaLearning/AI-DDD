<!-- ai-ddd-translation: source=ISS-0049-CHORE.md sha256=18f8facbfa8c80c9a226b4099666bd127f65477dc52d7fe9bb38019d7915d188 locale=ja -->

# ISS-0049-CHORE: 直近マージ済みアーカイブ（PR #40/#42/#43）の欠落仕様を補完・同期する

## 要求

`master` への直近マージにおける `openspec-sync-specs` の反映漏れを調査し、`specs/` が欠落したままマージ・アーカイブされた変更の delta spec を作成して、`openspec-sync-specs` により `openspec/specs/` へ同期する。

## 課題

- PR #1〜#48 および `openspec/changes/archive/` 配下の全 22 件を照合した結果、`specs/` を持つ 14 件はすべて `openspec/specs/` へ同期済みであった（`post-merge-close.yml` 導入後の PR #35 / #38 / #41 を含む）。
- 文書・ライセンス系の 5 件は `.openspec.yaml` に `skip_specs: true` を明示していた。
- 一方、直近にマージされた以下の 3 件は `specs/`（delta spec）も `skip_specs: true` も無いまま提案・アーカイブされており、`openspec/specs/` がマージ済みの振る舞いと乖離している:
  - PR #40 / #45（`2026-12-26-reduce-generated-diff-noise`、`ISS-0023-CHORE`）: 決定論的生成物に対するルート `.gitattributes` の `linguist-generated=true` 指定（手翻訳は除外）および `.github/pull_request_template.md`。
  - PR #42 / #47（`2026-12-27-spec-leakage-check`、`ISS-0021-FEATURE`）: `src/leakage.js` の実装漏洩検査、`--base` / 増分スコープ、英語基調 `spec.md` のみ対象とするフィルタ、`specLeakage` 設定検証、`verifyProject` 統合。
  - PR #43 / #48（`2026-12-28-toolchain-doctor`、`ISS-0024-CHORE`）: `ai-ddd doctor` CLI サブコマンド、`distribution` 永続化と `openspec/config.yaml` フォールバック、Playwright Chromium 検出、`tests/run-all.mjs` と `.github/workflows/pr-check.yml` での `--require-all` 強制。

## 期待する姿

- 1 つの新規 OpenSpec change（`backfill-missing-specs`）で、上記 3 件を網羅する delta spec（`cli-installer`、`pre-review-sync`、新規 `spec-leakage`、新規 `toolchain-doctor`）を作成する。
- `openspec-sync-specs` によって `openspec/specs/` へ反映し、`openspec validate --specs` で検証する。
- 更新・追加されたメイン仕様およびアクティブ変更成果物の日本語翻訳（`spec.ja.md` と `i18n/ja/`）を作成し、刻印する。
- 既存のアーカイブ済み変更および実装コード（`src/*`、`tests/*`、`.github/*`、`examples/*`）は変更しない。

## パラメーター

* [x] 1. 欠落仕様の補完・同期ワークフロー: 選択肢A（新規 GitHub Issue + pre-issue を起票し、1 つの新規 OpenSpec change で delta spec を作成して `openspec-sync-specs` で仕様同期する）
  * [x] 選択肢A: 新規 GitHub Issue + pre-issue を起票し、1 つの新規 OpenSpec change で delta spec を作成して `openspec-sync-specs` で仕様同期する(推奨:トレーサビリティを維持しつつ公式同期手順を 1 回で完結できるため)
  * [ ] 選択肢B: PR #40 / #42 / #43 ごとに個別の Issue + OpenSpec change を立てて同期する(備考:PR・アーカイブサイクルが 3 回発生する)
  * [ ] 選択肢C: OpenSpec を省略して `openspec/specs/` へ直接追記する(備考:リポジトリ既定の OpenSpec ワークフローを迂回する)
* [x] 2. 補完対象とする `specs/` 未作成アーカイブのスコープ: 選択肢A（3 件すべて: PR #40 `reduce-generated-diff-noise`、PR #42 `spec-leakage-check`、PR #43 `toolchain-doctor`）
  * [x] 選択肢A: 3 件すべて（`reduce-generated-diff-noise`、`spec-leakage-check`、`toolchain-doctor`）(推奨:監査で判明した仕様ギャップをすべて解消するため)
  * [ ] 選択肢B: CLI・検証の振る舞いを伴う 2 件（`spec-leakage-check`、`toolchain-doctor`）のみ(備考:PR #40 の振る舞いがメイン仕様に未記録のまま残る)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/49
- 関連: #21, #23, #24, #40, #42, #43, #45, #47, #48
- 合意日: 2026-12-28
