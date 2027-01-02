<!-- ai-ddd-translation: source=../../../../specs/loop-engineering/spec.md sha256=37d86900249514f3f4838962300e55730058c8ec6757c74905f276e7cbac02c3 locale=ja -->

## ADDED Requirements

### Requirement: Independent review cycles and loop exit criteria
ループエンジンは `recordReviewCycle` で独立サブエージェントのレビュー／修正サイクルを記録（`iterations` および変更ごとのリトライ回数を加算）し、`evaluateExitCriteria` で終了判定を行わなければならない（SHALL）。決定論的チェックがすべて成功し、ブロッキング指摘が 0 件となり、レポートが完成している場合のみ終了できる（MUST）。

#### Scenario: Exit blocked until all criteria hold
- **GIVEN** `deterministicPassed: true`、`blockingFindings: 1`、`reportComplete: true`
- **WHEN** `evaluateExitCriteria` を実行したとき
- **THEN** 残存するブロッキング指摘を理由に `canExit: false` を返す

### Requirement: Mode-specific merge authority helper
`getMergeAuthority` は `ISS-0057#4` を適用する単一のヘルパーでなければならない（SHALL）。`HITL` はすべての変更で人間マージを要求し、`HOTL` は内部の feature/EPIC ブランチへの AI マージを許可しつつ release/ベースブランチで人間承認を要求し、`HOOTL` は `git.hootlMergePolicy.enabled` と厳格 CI がともに有効な場合のみベースへの AI マージを許可する。

#### Scenario: Merge authority respects mode and target branch
- **GIVEN** デフォルト設定（`git.hootlMergePolicy.enabled: false`）
- **WHEN** `getMergeAuthority` で `HITL`、`HOTL`（`epic/foo` と `master`）、`HOOTL`（`master`）を評価したとき
- **THEN** `HITL` は人間、`HOTL` は `epic/foo` で AI・`master` で人間、`HOOTL` は有効化まで自律マージ不可となる

### Requirement: Run budgets, kill switch, and safe rollback
プラットフォームは設定可能な `loop` 予算（`maxChanges`、`maxIterations`、`maxRetriesPerChange`）とリポジトリの停止／キルスイッチ（ファイルまたは環境変数）を `evaluateLoopGuard` と `setKillSwitch` で管理しなければならない（SHALL）。`planRollback` は非破壊的な `git revert` 計画を生成し、指定時に実行し、`state.rollbacks` および監査 JSONL ログへ記録しなければならない（SHALL）。

#### Scenario: Guard blocks paused runs or exceeded budgets
- **GIVEN** 停止ファイルが存在する、または `AI_DDD_LOOP_PAUSE=1`、または `iterations` が `maxIterations` を超えたアクティブなループ
- **WHEN** `evaluateLoopGuard` を実行したとき
- **THEN** ブロック理由を明示して `allowed: false` を返す
