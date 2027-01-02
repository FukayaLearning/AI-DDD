<!-- ai-ddd-translation: source=../../design.md sha256=53218be1d1d4201ef5da69ad1f1afb2dc0292982927f26601316766be482397d locale=ja -->

# 設計

## アプローチ

1. **`src/roadmap.js`**: `ORIGINS = ["human", "ai-sub-issue"]`、`origin`/`parent`/`delegated_at` 解析・検証、`delegated:<date>` 描画、`checkSubIssueCreation`（正規化一致／Jaccard >= 0.75、上限）、`buildIssueFlowReport` を追加する。
2. **`src/cli.js`**: `roadmap --flow` および `loop sub-issue-check` を接続する。
3. **文書・スキル**: `docs/issue-rules.md`（`.ja.md`）と `skills/loop-hootl/SKILL.md`（ルート＋4例へ同期）を更新する。
