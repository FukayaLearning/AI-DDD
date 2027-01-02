<!-- ai-ddd-translation: source=../../design.md sha256=4c76cede00dce72426247c1de90ca86e8da1050a5ad6b0ef53d81360945cacb6 locale=ja -->

# 設計

## アプローチ

1. **`src/evidence.js`**: `parseEvidenceReadme`（単一行／箇条書き両対応）、`isExcludedFromStaleness`、Git 鮮度検査、アクティブ変更での `evidence/index.md` 必須化、`generateEvidenceIndex`、オプトイン `reproduce: true`（不足ツールチェーンは理由付きスキップ）を追加する。
2. **`src/cli.js`**: `evidence` コマンドに `--index` と `--reproduce` を接続する。
3. **既存 EPIC 変更への展開**: 全9変更に `evidence/index.md` と最小限の `Allow-Modified:` を付与し、本変更を含む全10アクティブ変更で `evidence --check` を通す。
