<!-- ai-ddd-translation: source=../../../../specs/cli-installer/spec.md sha256=8ce060f4cb450f67e33390ed5fe5b4b19f5c8b941197c07fdf179b7124e28844 locale=ja -->

## ADDED Requirements

### Requirement: Review feedback CLI and verifier integration
CLI は `ai-ddd review <finding|perspective|consolidate|resolve|check>`（および `ai-ddd review --check`）を公開しなければならない（SHALL）。`verifyProject` は `docs` と `ddd` の両プロファイルで `checkReviews` を呼び出し、レビュー指摘記録が存在しない場合はクリーンにスキップしなければならない（MUST）。

#### Scenario: Verifier invokes checkReviews cleanly across profiles
- **GIVEN** レビュー指摘記録が存在しない、または検証済みクローズ記録を持つリポジトリ
- **WHEN** `ai-ddd verify --profile docs` または `ai-ddd verify --target <dir>` を実行したとき
- **THEN** 検証は成功し、未クローズの指摘がある場合は失敗する
