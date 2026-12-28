<!-- ai-ddd-translation: source=../../proposal.md sha256=ed0ca78ac4b2046f6947ed89fba048c55d489d3b0239441cd0d4265906db2eb4 locale=ja -->

# 提案
Issue: ISS-0023-CHORE

## 理由
レビュー担当が `docs/roadmap.md`、`docs/roadmap.ja.md`、`docs/traceability/matrix.md` などの自動生成ファイルの大きな差分をスクロールする必要がある。生成物に `linguist-generated=true` を設定することで、GitHub PR 差分上で折りたたむ一方、人間が意味レビューを行う翻訳ファイルは表示したままにする。

## 変更内容
- リポジトリ直下に `.gitattributes` を追加し、生成物（`docs/roadmap.md`、`docs/roadmap.ja.md`、`docs/traceability/matrix.md`、`examples/*/docs/traceability/matrix.md`）に `linguist-generated=true` を設定する。
- ISS-0023-CHORE#1 選択肢B に従い、人間が意味レビューを行う翻訳ファイル（`**/*.ja.md`、`openspec/specs/**/spec.*.md`）は折りたたまない。`docs/roadmap.ja.md` は `docs/issues/*.md` の `title_ja`（折りたたまない）から `ai-ddd roadmap` で決定論的に自動生成されるため明示的な例外とする。
- `.github/pull_request_template.md` を追加し、生成物は折りたたまれているため差分レビューは元ファイルと CI の再生成検査に委ねる旨を明記する。
- 生成物の先頭に「do not edit」コメントがあることを確認する。

## 影響範囲
- リポジトリ直下: `.gitattributes`
- GitHub PR UX: `.github/pull_request_template.md`
- 課題 / ロードマップ: `docs/issues/ISS-0023-CHORE.md`、`docs/issues/ISS-0023-CHORE.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- 決定済みパラメーター:
  - ISS-0023-CHORE#1: 選択肢B（翻訳ファイルは折りたたまない）
  - ISS-0023-CHORE#2: 選択肢A（リポジトリ直下の `.gitattributes`）
