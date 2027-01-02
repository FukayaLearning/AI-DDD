<!-- ai-ddd-translation: source=../../proposal.md sha256=e696ea6595d5a405cb261d87763d6b8f3e3a90e63be80c059545aa809491757c locale=ja -->

# 提案

Issue: ISS-0059-FEATURE

## 背景

自律ループおよびバッチループには、自己確証や無限ループ、回復不能なマージを避けるため、明示的な終了条件、独立レビュー／修正サイクルの記録、モード別マージ権限、実行予算上限、リポジトリ単位のキルスイッチ、および安全なリバート手順が必要である。

## 変更内容

- `src/config.js` および `ai-ddd.config.json` に任意の `loop` 設定（`budgets.maxChanges`、`budgets.maxIterations`、`budgets.maxRetriesPerChange`、`killSwitchFile`、`killSwitchEnv`）を追加する。
- `src/loop.js` を後方互換で拡張し、`checkKillSwitch`、`setKillSwitch`、`evaluateLoopGuard`、`evaluateExitCriteria`、`getMergeAuthority`、`recordReviewCycle`、`planRollback` を実装し、`report.md` に `## AI Review Cycles`、`## Budget Usage`、`## Rollbacks` を描画する。
- `src/cli.js` に `ai-ddd loop guard|pause|resume|review-cycle|rollback` サブコマンドを追加する。
- `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md` を更新してルートおよび全4例へ同期し、`docs/loop-workflows.md`（およびスタンプ済み `.ja.md`）を追加して `ai-ddd.config.json` に登録する。
- `tests/loop.test.mjs` を拡張し、検証証跡およびマイルストーンのフル `npm test -- --require-all` + `npm run verify:examples` を記録する。

## 機能

### 変更機能

- `loop-engineering`: 独立レビュー／修正サイクル追跡、終了／リトライ条件、`ISS-0057#4` 準拠のマージ権限、実行予算、キルスイッチ、ロールバック手順、およびワークフロー文書。

## 影響範囲

- 変更モジュール: `src/config.js`、`src/loop.js`、`src/cli.js`、`ai-ddd.config.json`、`tests/loop.test.mjs`。
- 新規文書: `docs/loop-workflows.md`（および `docs/loop-workflows.ja.md`）。
- 同期対象: `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md`（ルートおよび全4例）。
- `state.json` スキーマ v1 に対する後方互換拡張。
