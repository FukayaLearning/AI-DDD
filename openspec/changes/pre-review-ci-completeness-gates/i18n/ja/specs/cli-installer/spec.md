<!-- ai-ddd-translation: source=../../../../specs/cli-installer/spec.md sha256=92990e74ce3f24419c93ffb21557d33ad18f3bfaac872421eb6712d5877991fc locale=ja -->

# Spec Delta

## ADDED Requirements

### Requirement: Docs verification profile, link checking, and agent-doc parity
`ai-ddd verify` は `--profile <ddd|docs>` を受け付けなければならない（SHALL）。`docs` プロファイルでは翻訳、用語集、ロードマップ、証跡、`README`/`docs`/`openspec/specs`/`examples` の相対リンク/アンカー（`<file>:<line>` 報告）、および `AGENTS.md`/`CLAUDE.md` 同期を検査する。

#### Scenario: Broken relative doc link fails with file and line
- **GIVEN** `docs/` 配下 5 行目に壊れた相対リンクを含む Markdown ファイル
- **WHEN** `ai-ddd verify --profile docs --target <dir>` を実行する
- **THEN** 終了コード 1 でファイルパスと行番号 `5` を含む `[Broken Doc Link]` を報告する

#### Scenario: AGENTS.md and CLAUDE.md drift fails verification
- **GIVEN** `AGENTS.md` と `CLAUDE.md` に差分がある
- **WHEN** `ai-ddd verify --profile docs --target <dir>` を実行する
- **THEN** 終了コード 1 で `[Agent Doc Drift]` を報告する

### Requirement: Evidence check skips cleanly when no active changes exist
`--change` 省略時かつアクティブ変更が 0 件の場合、`ai-ddd evidence --check` は終了コード 0、`skipped: true`、および `SKIP:` ログを返さなければならない（MUST）。

#### Scenario: Zero active changes skips evidence check with log
- **GIVEN** アクティブ変更が存在しないリポジトリ
- **WHEN** `ai-ddd evidence --check --target <dir>` を実行する
- **THEN** 終了コード 0 で `SKIP:` 行を出力する

### Requirement: Traceability matrix freshness verification
`ddd-driven` プロジェクトに `docs/traceability/matrix.md` が存在する場合、`ai-ddd verify` は鮮度を検証し陳腐化時に `[Stale Traceability Matrix]` で失敗しなければならない（MUST）。

#### Scenario: Stale traceability matrix fails verification
- **GIVEN** 再生成結果と一致しない `docs/traceability/matrix.md`
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 終了コード 1 で `[Stale Traceability Matrix]` を報告する
