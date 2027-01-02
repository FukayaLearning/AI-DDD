<!-- ai-ddd-translation: source=../../../../specs/review-feedback/spec.md sha256=fb00e5600ccb65e371069b2e7ba9384decabfa3ec446d997f878ff616773feb0 locale=ja -->

# review-feedback Specification

## 目的

複数エージェントおよび人間のレビュー指摘をコンフリクトのない 1 指摘 1 ファイルと観点別進捗記録としてリポジトリに永続化し、`RV-<change>-NNN` へ統合（GitHub コメント削除マニフェスト付き）したうえでクローズ状態と対応コミットを機械検査する。

## ADDED Requirements

### Requirement: Dual storage scopes and conflict-free per-finding files
`src/reviews.js` は `scope: "change"`（`openspec/changes/<change>/evidence/reviews/`）と `scope: "persistent"`（`docs/reviews/<change>/`）を支援しなければならない（SHALL）。`recordReviewFinding` は各指摘を front-matter（`comment_id`、`github_comment_id`、`perspective`、`group_key`、`reviewer`、`source`、`status`、`created_at`）付きの `findings/<comment-id>.md` に個別保存し、`findings/` 外へ脱出する危険な ID を拒否しなければならない（MUST）。

#### Scenario: Concurrent findings isolate into separate files
- **GIVEN** コメント ID `101` と `102` で指摘を記録する2人のレビュアー
- **WHEN** `change` または `persistent` スコープで `recordReviewFinding` を実行したとき
- **THEN** 互いに上書きせず `findings/101.md` と `findings/102.md` が個別に作成される

### Requirement: Per-perspective progress and grouped RV consolidation
`setPerspectiveProgress` は `perspectives/<perspective>.json`（`pending` | `in_progress` | `completed`）を書き出さなければならない（SHALL）。`consolidateReviewFindings` は `force: true` でない限り未完了観点がある間の統合を拒否し、`groupKey` / `perspective` で `RV-<change>-NNN` に集約して `feedback.md`・`consolidation.json`・`deleteGithubCommentIds` を出力しなければならない（MUST）。

#### Scenario: Consolidation waits for perspectives and emits cleanup manifest
- **GIVEN** `security`（completed）と `spec`（in_progress）、および `githubCommentId` を持つ指摘群
- **WHEN** `spec` 完了前後で `consolidateReviewFindings` を実行したとき
- **THEN** 1回目は失敗し、2回目は `RV-<change>-001` と `deleteGithubCommentIds` を含む `feedback.md`・`consolidation.json` を出力する

### Requirement: Resolution updates and mechanical checkReviews verification
`updateFindingResolution` は `RV-<change>-NNN` の `status`（`open` | `in_progress` | `closed`）・`addressed_by`・`closed_by` を更新し `feedback.md` を再生成しなければならない（SHALL）。`checkReviews` はレビュー指摘成果物を持たないディレクトリ（`guide.md` のみ等）をスキップし、未完了観点・未統合指摘・未クローズ項目・欠落または存在しない `addressed_by` Git コミットで失敗しなければならない（SHALL）。

#### Scenario: Check fails on open or bad commit and passes when closed
- **GIVEN** Git リポジトリ内の統合済みレビュー記録
- **WHEN** 未クローズ、存在しない SHA でのクローズ、妥当なコミット SHA でのクローズの各状態で `checkReviews` を実行したとき
- **THEN** 最初の2回は明示的な診断で失敗し、3回目は成功する
