<!-- ai-ddd-translation: source=../../design.md sha256=60aaaee5e65f6fddf742db4677277daa93fc895af84273a17ccfe08f8b663f94 locale=ja -->

# 設計

## アプローチ
1. `docs/` と `examples/` にまたがる生成物を一括管理するため、リポジトリ直下に `.gitattributes` を配置する（ISS-0023-CHORE#2 選択肢A）。
2. 決定論的に自動生成される出力のみに `linguist-generated=true` を設定する:
   - `docs/roadmap.md`
   - `docs/roadmap.ja.md`
   - `docs/traceability/matrix.md`
   - `examples/*/docs/traceability/matrix.md`
3. 翻訳ファイル（`**/*.ja.md`、`openspec/specs/**/spec.*.md`）は人間が PR 差分で意味レビューするため、`linguist-generated=true` を設定しない（ISS-0023-CHORE#1 選択肢B）。
4. `.github/pull_request_template.md` を追加し、生成物は折りたたまれているため元ファイルと CI の再生成検査を参照する旨を簡潔に案内する。

## 検証
- 生成物（`true` 期待）と翻訳ファイル（`unspecified` 期待）に対して `git check-attr linguist-generated` を実行する。
- リポジトリ内の既存生成物の先頭に `do not edit` コメントがあることを確認する。
- `node bin/ai-ddd.js roadmap --check --target .`、`node bin/ai-ddd.js glossary --check --target .`、`node bin/ai-ddd.js verify --target .` を実行する。
