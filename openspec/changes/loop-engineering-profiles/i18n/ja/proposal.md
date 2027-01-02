<!-- ai-ddd-translation: source=../../proposal.md sha256=81320ad03aa3e644f44d499551a7c0db50b4bcf22be8e64ca5e786cf5187f004 locale=ja -->

# Proposal
Issue: ISS-0056-FEATURE

## Why

現在の OpenSpec ワークフローは change ごとの人間レビュー（`HITL`）を前提としており、複数 change（`HOTL`）や自律開発（`HOOTL`）向けの明示的な実行プロファイル、専用スキルの入口、決定的なループ状態、統一レポート形式が存在しない。第一級のレビューモードを定義し、`loop-hotl` / `loop-hootl` スキルおよび `ai-ddd loop` CLI の状態管理を提供することで、Loop Engineering EPIC（`epic/loop-engineering`）の後続 Issue を HOTL モードで進められるようにする。

## What Changes

- `HITL`、`HOTL`、`HOOTL` を、レビュー単位・境界・人間の責務が明確な第一級のレビューモードおよび実行プロファイルとして定義する。
- `src/loop.js` を追加し、`src/cli.js` に `ai-ddd loop <init|checkpoint|report|check>` を配線して、ループ状態（`docs/loops/<run-id>/state.json`）、チェックポイント、構造化レポート（`docs/loops/<run-id>/report.md`）、PR サマリーラベル（`Mode: <HITL|HOTL|HOOTL>`, `Review-Unit: <unit>`）を決定的に管理する。
- 既存の OpenSpec スキルと併置する専用 AI-DDD スキル `skills/loop-hotl/SKILL.md` と `skills/loop-hootl/SKILL.md` を追加し、ルートリポジトリの `.{agents,claude,github,hermes}/skills/` に配置する。また `src/installer.js`、`scripts/check-drift.mjs`、`examples/*` を拡張してドリフトなしで配布・検証する。
- レポートのスキーマと格納先を `docs/reviews/` 規約（`ISS-0018-FEATURE` / `ISS-0008-CHORE`）と整合させ、7つの新プラットフォーム用語（`Loop Engineering`, `HITL`, `HOTL`, `HOOTL`, `Execution Profile`, `Batch Branch`, `Provisional Specification`）を `docs/glossary.md` と `docs/glossary.ja.md` に登録する。
- `ISS-0056-FEATURE` の合意済みパラメーターを記録する:
  - パラメーター1（選択肢A）: 起動するスキルと作業単位でレビューモードを選択する（`openspec-propose` = HITL、`loop-hotl` = HOTL、`loop-hootl` = HOOTL）。
  - パラメーター2（選択肢A）: モードとレビュー単位をループ実行・change のメタデータに記録し、PR のタイトル/本文ラベルにも反映する。
  - パラメーター3（選択肢A）: HOTL/HOOTL レポートには仕様差分、暫定 TODO、検証エビデンス、プロダクトの振る舞いの要約、Issue の流れの要約を含める。
  - パラメーター4（選択肢A）: 既存の OpenSpec スキルと併置する専用 AI-DDD スキルを追加する。
  - パラメーター5（選択肢A）: 統一された永続レポート格納先（`docs/reviews/` と整合する `docs/loops/<run-id>/`）と PR 本文サマリーを併用する。
  - パラメーター6（選択肢A）: スキルが推論とオーケストレーションを担い、`ai-ddd` CLI がループ状態・チェックポイント・レポート検証を決定的に管理する。

## Capabilities

### New Capabilities
- `loop-engineering`: 第一級の `HITL`/`HOTL`/`HOOTL` レビューモードと実行プロファイル、マルチエージェント向けの専用 `loop-hotl`/`loop-hootl` スキル、決定的な `ai-ddd loop` 状態・チェックポイント・レポート CLI 管理、PR メタデータラベル付き統一構造化レポート、およびプラットフォーム用語集登録を定義する。

### Modified Capabilities

*(なし。`pr-scope-check`、`post-merge-close`、`issue-roadmap`、`pre-review-sync` 等の既存 capability への変更は `ISS-0057`、`ISS-0019`、`ISS-0060` に委譲する。)*

## Impact

- 新規ファイル: `src/loop.js`、`skills/loop-hotl/SKILL.md`、`skills/loop-hootl/SKILL.md`、`tests/loop.test.mjs`、およびルートと `examples/{typescript,python,go,rust}/` 配下の `.{agents,claude,github,hermes}/skills/{loop-hotl,loop-hootl}/SKILL.md`。
- 変更ファイル: `src/cli.js`、`src/installer.js`、`scripts/check-drift.mjs`、`tests/run-all.mjs`、`tests/cli.test.mjs`（スキル一覧のアサーションがある場合）、`docs/glossary.md`、`docs/glossary.ja.md`。
- 新規の実行時 npm 依存はゼロ（Node.js 組み込みモジュールのみ）。
