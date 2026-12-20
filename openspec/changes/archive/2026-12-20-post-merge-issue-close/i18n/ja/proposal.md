<!-- ai-ddd-translation: source=../../proposal.md sha256=f331de8ef007aa2d2e5aca03e435ef740cb8789515256694028abdd07968fe17 locale=ja -->

# 提案
Issue: ISS-0034-FEATURE

## 背景（Why）
現在は `master` への PR マージ後に、OpenSpec 変更の archive、pre-issue の `status: done` 更新、派生 `.ja.md` 翻訳ファイルの再刻印、`docs/roadmap*.md` の再生成、GitHub Issue クローズを手動または AI エージェントで後続コミットとして実施している。PR 作成前に `openspec sync` を実行し、クローズ／archive を決定論的な CI パイプラインへ移すことで、AI 依存をなくし、status やロードマップの陳腐化を防ぎ、レビュー指摘を `openspec update change` で対応できるようにする。

## 変更内容（What Changes）
- 決定論的なマージ後クローズモジュール（`src/post-merge.js`）を追加し、`ai-ddd roadmap --close`（`src/cli.js`）として公開する。`src/roadmap.js` の `findProposalIssueLine` を再利用向けに export する。
- `pull_request`（`types: [closed]`, `branches: [master]`）かつ `merged == true` をトリガーとし、`chore/close-issue-*` ブランチのループガードを備えた `.github/workflows/post-merge-close.yml` を追加する。
- 本文に `Closes #<issue>` を含めた自動後続 PR（`chore/close-issue-pr-<N>`）を `master` 向けに作成し、`allow_auto_merge` が有効な場合は `--auto`、未保護の場合は直接マージを行う。
- `tests/post-merge.test.mjs` にユニット／CLI テストを追加し、`tests/run-all.mjs` に登録する。
- `docs/issue-rules.md` を更新し、PR 作成前の `openspec sync` とマージ後パイプラインによる archive／クローズ手順を明記する。

## ケイパビリティ

### 新規ケイパビリティ
- `post-merge-close`: `master` への PR マージ後に、対象特定・archive・pre-issue クローズ・翻訳再刻印・ロードマップ再生成・後続 PR 作成を決定論的に行う。

### 変更ケイパビリティ
なし。

## 影響範囲
- `src/roadmap.js`: `findProposalIssueLine` を export
- `src/post-merge.js`: 新規の決定論的マージ後クローズ処理
- `src/cli.js`: `ai-ddd roadmap --close` フラグとヘルプを追加
- `.github/workflows/post-merge-close.yml`: 新規のマージ後 GitHub Actions ワークフロー
- `tests/post-merge.test.mjs`, `tests/run-all.mjs`: 新規テストスイート
- `docs/issue-rules.md`: 運用ドキュメント更新
