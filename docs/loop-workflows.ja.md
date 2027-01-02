<!-- ai-ddd-translation: source=loop-workflows.md sha256=f40728f5456c333fe82e55c90e04654d3b4331063ea251ffeba87a31d4ade33c locale=ja -->

# ループレビュー・修正・ガード・マージワークフロー

本文書は、`HITL`、`HOTL`、`HOOTL` 実行プロファイルにおける AI レビュー／修正サイクル、終了条件、モード別マージ権限、実行予算、キルスイッチ、および監査付きロールバックの運用契約を定める（`ISS-0059-FEATURE`）。

## 1. 独立 AI レビュアー

- 各変更は**事前コンテキストを持たない独立レビューサブエージェント**で検査する（`skills/ddd-workflow/SKILL.md` の 3 ロール運用に準拠）。
- 各サイクルは `ai-ddd loop review-cycle --run-id <id> --change <name> [--blocking <n>] [--resolved <n>] [--passed]` で記録する。

## 2. 終了条件とリトライ上限

`evaluateExitCriteria` は次の 3 条件がすべて満たされた場合**のみ**終了を許可する。
1. 決定論的検証チェックがすべて成功している。
2. ブロッキング指摘が 0 件である。
3. 構造化ループレポート（`docs/loops/<run-id>/report.md`）が完成している。

連続失敗は `loop.budgets.maxRetriesPerChange`（既定 `3`）で上限管理し、超過時はエスカレーション（`--run-status escalated`）する。

## 3. マージ権限（単一情報源: `ISS-0057#4`）

`getMergeAuthority` は次の規則を適用する。

| モード | 内部ブランチ（`feat/*`、`epic/*`、`develop`） | ベース／リリースブランチ（`master`、`release/*`） |
| :--- | :--- | :--- |
| `HITL` | 人間承認必須 | 人間承認必須 |
| `HOTL` | AI マージ可 | 人間バッチ承認必須 |
| `HOOTL` | AI マージ可 | `git.hootlMergePolicy.enabled: true` かつ `requireStrictCi: true` の場合のみ許可 |

## 4. 人間レビュー指摘への対応

- 履歴を書き換えず**同一作業ブランチ**で修正し、再検査および独立レビューを再実行して解決を記録する。

## 5. 実行予算とキルスイッチ

`ai-ddd.config.json` の既定値:

```json
"loop": {
  "budgets": {
    "maxChanges": 20,
    "maxIterations": 50,
    "maxRetriesPerChange": 3
  },
  "killSwitchFile": ".ai-ddd/loop-pause",
  "killSwitchEnv": "AI_DDD_LOOP_PAUSE"
}
```

- 実行前／リトライ前の検査: `node bin/ai-ddd.js loop guard --run-id <id> [--change <name>]`
- リポジトリ全体の一時停止／再開: `node bin/ai-ddd.js loop pause --reason "..."` / `node bin/ai-ddd.js loop resume`

## 6. 安全なロールバック手順

自律マージの不具合に対し強制プッシュや履歴改変は行わない。`state.json` と `git.hootlMergePolicy.auditLogPath`（`docs/loops/audit.jsonl`）の両方に監査記録を残すリバート計画を生成（必要時に実行）する。

```bash
node bin/ai-ddd.js loop rollback --run-id <id> --commit <sha> --reason "<why>"
node bin/ai-ddd.js loop rollback --run-id <id> --commit <sha> --reason "<why>" --execute
```
