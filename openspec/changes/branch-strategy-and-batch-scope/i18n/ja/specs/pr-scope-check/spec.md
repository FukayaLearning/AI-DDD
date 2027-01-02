<!-- ai-ddd-translation: source=../../../../specs/pr-scope-check/spec.md sha256=537285bb198fe8221d7523278a39f77166fe92069433eab1085c3978816285d4 locale=ja -->

# Spec Delta

## ADDED Requirements

### Requirement: Auditable batch branch exemption for multiple changes
`ai-ddd pr-scope` は head ブランチが `git.batchBranchPatterns` に一致し、かつ `--batch-label` または有効な PR 本文メタデータ（`Mode: HOTL|HOOTL` と `Review-Unit:`）がある場合に限り複数変更 PR を例外許可しなければならない（MUST）。例外時は `[Batch Branch Scope]` を出力し、`[PR Size Warning]` の代わりに情報サマリー `[Batch PR Size Summary]` を出力する。

#### Scenario: Allowlisted batch branch with explicit marker passes
- **GIVEN** 2 変更を含む `epic/loop-engineering` と有効な `Mode: HOTL` / `Review-Unit:`（または `--batch-label`）
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 0 で `[Batch Branch Scope]` を報告する

#### Scenario: Allowlisted batch branch without marker or label still fails
- **GIVEN** マーカーもラベルもない `epic/loop-engineering`（2 変更）
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 1 で `[Multiple Changes]` を報告する

#### Scenario: Batch PR exceeding size threshold reports informational summary
- **GIVEN** 60 ファイル・2500 行を含む例外許可済みバッチ PR
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 0 で `[Batch PR Size Summary]` を出力する

### Requirement: Multi-archive post-merge follow-up exemption
`ai-ddd pr-scope` は `chore/close-issue-*` ブランチが複数の `archive/...` 変更のみを含む場合に `[Post-Merge Archive Scope]` とともに許可しなければならない（MUST）。非アーカイブ変更が混在する場合は `[Multiple Changes]` で失敗する。

#### Scenario: Follow-up PR archiving multiple batch changes passes
- **GIVEN** `archive/2027-01-01-alpha` と `archive/2027-01-01-beta` のみを変更する `chore/close-issue-pr-99`
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 0 で `[Post-Merge Archive Scope]` を出力する

#### Scenario: Follow-up PR mixing active and archived changes fails
- **GIVEN** アーカイブ変更とアクティブ変更 `gamma` を混在させた `chore/close-issue-pr-99`
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 1 で `[Multiple Changes]` を出力する
