# Tasks

## 1. Concept documents

- [x] 1.1 `docs/concept.md` を作成する。主目的、層の整理（要求 > 課題 > 要件・仕様 > 設計）、課題ID とロードマップ、人間レビューの位置、差し戻しの原則、プロトタイプ駆動の 6 節を持ち、`README.md`・`docs/glossary.md`・`docs/issue-rules.md`・`examples/*/README` へ相対リンクする。見出しとファイルの存在を `grep` で確認する
- [x] 1.2 `docs/concept.ja.md` を作成し、英語版と同じ節構成で翻訳する。`node bin/ai-ddd.js i18n stamp --target . docs/concept.ja.md` で `ai-ddd-translation` ヘッダを付与し、`source=concept.md`・`locale=ja` を確認する
- [ ] 1.3 [verify] Issue #6 の要求・パラメーター 1〜3 の決定と照らして内容をレビューし、`evidence/1.3/review.md` に観点・対象ファイル・期待・実測・判定を記録する

## 2. README reference

- [ ] 2.1 `README.md` に concept への参照を追加し、README=How、concept=Why の役割分担を明記する。相対リンクが実在することを確認する
- [ ] 2.2 [verify] README と concept の役割分担・リンク・表現をレビューし、`evidence/2.2/review.md` に記録する

## 3. Issue record and roadmap

- [x] 3.1 `docs/issues/ISS-0006-CHORE.md` を `status: proposed` / `change: document-concept` に更新し、パラメーター 1〜3 の決定値を記録する（パラメーター1 は推奨 A を採用）
- [ ] 3.2 `node bin/ai-ddd.js roadmap --write --target .` で roadmap を再生成し、`node bin/ai-ddd.js roadmap --check --target .` が通ることを確認する
- [ ] 3.3 [verify] `node bin/ai-ddd.js roadmap --check --target .` を実行し、roadmap と課題ファイルが整合することを確認する。`evidence/3.3/` に `README.md`・`check.sh`・`result.txt` を置く

## 4. Integration

- [ ] 4.1 [verify] `openspec validate document-concept --strict`、`node bin/ai-ddd.js glossary --check --target .`、`node bin/ai-ddd.js roadmap --check --target .`、`npm test` を実行し、仕様検証・用語集・roadmap・既存テストが通ることを確認する。`evidence/4.1/` に `README.md`・`check.sh`・`result.txt` を置く
- [ ] 4.2 [verify] concept と日本語版の相対リンク・翻訳ヘッダ・節構成をレビューし、`evidence/4.2/review.md` に記録する

## Workflow follow-up

- 人間のレビューを経て change を archive する。
- GitHub Issue #6 の本文の `## 未決` → `## パラメーター` 同期は、パラメーター改名 change のフォローアップとして人間の確認後に実施する。
- archive 後、`node bin/ai-ddd.js roadmap --check --target .` と `npm test` を再実行する。
- `evidence/` は archive 時も変更しない。
