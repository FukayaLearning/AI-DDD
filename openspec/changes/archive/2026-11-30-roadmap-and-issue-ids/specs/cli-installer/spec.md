# Spec Delta

## ADDED Requirements

### Requirement: Roadmap generation and verification command
CLI は `ai-ddd roadmap --write --target <dir>` で `docs/issues/` から `docs/roadmap.md` と `docs/roadmap.ja.md` を生成 SHALL する。`ai-ddd roadmap --check --target <dir>` は roadmap と課題ファイルの整合を検査し、違反があれば終了コード 1 で失敗 SHALL する。`--json` 指定時は結果を JSON で標準出力に出力 SHALL する。`docs/issues/` が存在しない場合は検査をスキップ SHALL する。

#### Scenario: Roadmap is generated
- **GIVEN** `docs/issues/` に合意済み課題ファイルがある
- **WHEN** `ai-ddd roadmap --write --target <dir>` を実行する
- **THEN** `docs/roadmap.md` と `docs/roadmap.ja.md` が生成され、コマンドは終了コード 0 で終了する

#### Scenario: Inconsistent roadmap fails the check
- **GIVEN** `docs/issues/` に重複した課題ID がある
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、重複した ID を報告する

#### Scenario: Missing roadmap directory is skipped
- **GIVEN** `docs/issues/` を持たないプロジェクト
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査をスキップする
