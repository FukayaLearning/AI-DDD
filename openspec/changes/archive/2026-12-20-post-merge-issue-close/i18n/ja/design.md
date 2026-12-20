<!-- ai-ddd-translation: source=../../design.md sha256=9ceb67801dc96e680ffa816b3d52e4dc7bb59714458dd1aa2ffb9dbb7329391a locale=ja -->

# 設計

## 背景
`proposal.md` および `ISS-0034-FEATURE` を参照。現在 `master` にはブランチ保護がなく（`404`）、`allow_auto_merge` は `false` のため、後続 PR 方式は auto-merge（有効時）と直接マージ（未保護時）の双方に対応する。

## アーキテクチャと決定事項

### 1. 決定論的 CLI コマンド（`src/post-merge.js` + `ai-ddd roadmap --close`）
対象特定・archive・status 更新・翻訳再刻印・ロードマップ再生成を、ネットワーク呼び出しゼロ・AI 依存ゼロの純粋な Node.js モジュール（`src/post-merge.js`）に集約する。
- 入力:
  - `--target <dir>`（既定 `.`）
  - `--changed-files <path>`（マージされた PR で変更されたファイルパスの改行区切りリスト）
  - `--pr-title <text>` / `--pr-body-file <path>`（change 差分が一致しない場合のフォールバック）
  - `--date <YYYY-MM-DD>`（テスト用の決定論的 archive 日付上書き、既定は UTC 当日）
  - `--dry-run`（ファイル変更なしで計画のみ出力）
  - `--json`（構造化レポート）
- 対象特定:
  1. `changedFiles` から `^openspec/changes/([^/]+)/`（`archive` 除く）に一致する active change 名を抽出する。
  2. ディスク上に存在する各 active change について、`proposal.md` の `Issue:` 行を `findProposalIssueLine`（`src/roadmap.js` から再利用）で抽出する。
  3. 変更された `proposal.md` から Issue ID が 0 件だった場合のみ、`prTitle` + `prBody` から `ISS-<NNNN>-<TYPE>` / `ISS2-<NNNN>-<TYPE>` および GitHub クローズキーワード（`Closes #N` / `Fixes #N` / `Resolves #N`）を抽出して `docs/issues/` と突合する。該当 issue に active な `change:` がある場合は archive 対象に含める。
  4. Issue・change ともに 0 件の場合は `{ ok: true, skipped: true }` を返す。
  5. 複数一致した場合はすべて順番に処理する。
- 更新処理（`--dry-run` 時はスキップ）:
  1. 各 active `openspec/changes/<change>/` を `openspec/changes/archive/<YYYY-MM-DD>-<change>/` へ移動する（`--skip-specs` 相当。spec 同期は PR 作成前に実施済み）。移動先が既に存在する場合は上書きせず失敗する。
  2. 各対象 `docs/issues/ISS-*.md` の YAML front-matter の `status:` 行のみを `status: done` に更新する（既に `done` / `rejected` の場合は変更しない）。
  3. 更新した base issue に派生翻訳ファイル（例: `.ja.md`）がある場合は `src/i18n.js` の `stampTranslationFile` で SHA-256 を再刻印する。
  4. `loadIssueFiles` + `writeRoadmap` で `docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。
  5. 各対象 issue の `source` URL（または数値 `id`）から一意かつ昇順の `githubIssueNumbers` を返す。

### 2. GitHub Actions ワークフロー（`.github/workflows/post-merge-close.yml`）
- トリガー: `pull_request`（`branches: [master]`, `types: [closed]`）
- ガード: `github.event.pull_request.merged == true && !startsWith(github.head_ref, 'chore/close-issue-')`
- 権限: `contents: write`, `pull-requests: write`, `issues: write`
- `gh pr view` で変更ファイル・PR タイトル・PR 本文を取得し、`node bin/ai-ddd.js roadmap --close ... --json` を実行する。
- `skipped` または git 差分なしの場合は exit `0` で正常終了する。
- push 前に `roadmap --check`・`glossary --check`・`verify` を実行する。
- `chore/close-issue-pr-<PR_NUMBER>` を作成してコミット・push し、各 GitHub Issue 番号の `Closes #N` を本文に含めた後続 PR を作成する。
- `allow_auto_merge` が `true` なら `--auto --merge --delete-branch`、それ以外は `--merge --delete-branch`（ブランチ保護で拒否された場合は警告ログを出して PR をオープン維持）を実行する。

### 3. PR 作成前 / マージ後ワークフローの文書化
`docs/issue-rules.md` に、PR 作成前に `openspec sync` を実行し、archive・クローズ・ロードマップ再生成は `.github/workflows/post-merge-close.yml` が自動実行することを記載する。

## リスクとトレードオフ
- `GITHUB_TOKEN` で作成した PR は通常の `pull_request` チェックを起動しないため、`post-merge-close.yml` 内で `roadmap --check` / `glossary --check` / `verify` を実行して検証済みの状態でマージする。
- 単一 PR に複数 Issue が一致した場合は `ISS-0034-FEATURE#5` の決定に従いすべて順番にクローズする。
