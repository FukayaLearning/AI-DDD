<!-- ai-ddd-translation: source=../../design.md sha256=178e8ff0a425101a010d5ebb51cd0220f407e4642409089afd8372628acf1b0d locale=ja -->

# 設計

## アプローチ

既存の設定・ループ状態モジュールを後方互換で拡張する。

1. **`src/config.js`**: `DEFAULT_LOOP_CONFIG` を追加し、`loadProjectConfig` で任意の `raw.loop`（予算上限、キルスイッチファイル／環境変数）を検証する。
2. **`src/loop.js`**: v1 の `state.json` 読み込み時に `reviewCycles`、`rollbacks`、`iterations` を既定値で補完し、`checkKillSwitch`、`setKillSwitch`、`evaluateLoopGuard`、`evaluateExitCriteria`、`getMergeAuthority`、`recordReviewCycle`、`planRollback` を実装し、`report.md` に新セクションを描画する。
3. **`src/cli.js`**: `ai-ddd loop` に `guard`、`pause`、`resume`、`review-cycle`、`rollback` を接続する。
4. **スキル・文書**: `skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md` を更新・同期し、`docs/loop-workflows.md`（およびスタンプ済み `.ja.md`）を追加する。
