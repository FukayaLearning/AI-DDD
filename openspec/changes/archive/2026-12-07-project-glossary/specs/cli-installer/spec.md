# Spec Delta

## ADDED Requirements

### Requirement: Glossary reference-integrity verification command

CLI は `ai-ddd glossary --check [--target <dir>] [--json]` を提供 SHALL する。英語版・日本語版の存在、翻訳ヘッダの有無と陳腐化、相対リンクの解決、用語ID の一致、必須用語の存在を検査し、違反があれば終了コード 1 で失敗 MUST する。`docs/glossary.md` を持たないプロジェクトでは終了コード 0 でスキップ SHALL する。`--json` は結果を JSON で標準出力に出力 SHALL する。

#### Scenario: Valid glossary passes
- **GIVEN** `docs/glossary.md` と `docs/glossary.ja.md` が整合している
- **WHEN** `ai-ddd glossary --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査した用語数を報告する

#### Scenario: Project without glossary is skipped
- **GIVEN** `docs/glossary.md` を持たない生成プロジェクト
- **WHEN** `ai-ddd glossary --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査をスキップする

#### Scenario: JSON output reports violations
- **GIVEN** 用語ID が英語版と日本語版で一致しない
- **WHEN** `ai-ddd glossary --check --target <dir> --json` を実行する
- **THEN** 標準出力に `ok: false` と違反の配列を含む JSON が出力され、終了コードは 1 になる
