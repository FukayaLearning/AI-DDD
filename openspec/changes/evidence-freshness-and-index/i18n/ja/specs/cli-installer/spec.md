<!-- ai-ddd-translation: source=../../../../specs/cli-installer/spec.md sha256=59389bf649d7d6a1a789c87efd7fdc1dd314db2befe76c4849a25912cdcb4959 locale=ja -->

## ADDED Requirements

### Requirement: Evidence CLI index and reproduce flags
`ai-ddd evidence` は `openspec/changes/<name>/evidence/index.md` を出力する `--index --change <name>` と、`check.sh` を再実行して不足ツールチェーンのスキップ理由を出力する `--check --reproduce` を支援しなければならない（SHALL）。

#### Scenario: CLI generates index and runs reproduce check
- **GIVEN** 完了済み `[verify]` タスク証跡を持つアクティブ変更
- **WHEN** `ai-ddd evidence --index --change <name>` と `ai-ddd evidence --check --change <name> --reproduce` を実行したとき
- **THEN** `evidence/index.md` が生成され、結果が一致していればいずれも終了コード 0 で終了する
