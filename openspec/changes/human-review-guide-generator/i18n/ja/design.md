<!-- ai-ddd-translation: source=../../design.md sha256=f271dad2ec50c0c35a680c1bce81c348ae7c0b7c51d3502c43340ab137fd43ed locale=ja -->

# 設計

## アプローチ

1. **`src/reviews.js`**: アクティブ・アーカイブ双方を検索する `locateChangeDir` と、`docs/reviews/<change>/guide.md` を生成する `generateReviewGuide`（実在時のみ相対リンク出力、CI 委任項目と人間チェックリスト分離、GitHub 自動投稿なし）を追加する。
2. **`src/cli.js`**: トップレベル `review --help` インターセプト、`review --write --change`、および `review guide --change` を接続する。
3. **`.github/pull_request_template.md`**: 既存ファイルをその場で更新し、重複テンプレートは作らない。
