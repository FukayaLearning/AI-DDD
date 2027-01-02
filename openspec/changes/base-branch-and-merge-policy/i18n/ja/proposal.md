<!-- ai-ddd-translation: source=../../proposal.md sha256=af3ad184798cc2e27b04d3d013df31cbad22db5a2015c551914f28a1066c4aea locale=ja -->

# Proposal
Issue: ISS-0009-FEATURE

## Why

現在の AI-DDD は、ベースブランチを設定ファイルに記録せず初期化時に確認することもなく `master` を前提としている。ベースブランチの記録、マージコミット（`COMMIT_MESSAGES`）の推奨（squash は `author` からマージ実行者を失うため非推奨）、および `ISS-<NNNN>-<TYPE>` + `Change:` の件名形式を定めることで、レビュー対象とマージ実行者を成果物・CLI 検査・PR 説明の全体で一貫して追跡できるようにする。

## What Changes

- `src/config.js` に `DEFAULT_BASE_BRANCH`、`VALID_MERGE_METHODS`、`DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT`、`normalizeBaseBranch`、`detectGitDefaultBranch`、`formatMergeCommitSubject` を追加し、`buildProjectConfig` / `loadProjectConfig` を `git: { baseBranch, mergeMethod, mergeCommitSubjectFormat }` に対応させる。
- `ai-ddd init` に `--base-branch <name>` を追加し（対話プロンプトでは Git のデフォルトブランチを検出し、非 Git 時フォールバックは `"master"`）、`ai-ddd pr-scope` と `ai-ddd loop init` のデフォルトに `config.git.baseBranch` を反映する。また生成される `openspec/config.yaml` と `AGENTS.md` にベースブランチとマージ方式の指針を含める。
- ルート `ai-ddd.config.json` に `git` 設定を追加し、`docs/git-policy.md`（＋ `docs/git-policy.ja.md`）を作成する。`AGENTS.md`、`CLAUDE.md`（＋ `.ja.md`）、`.github/pull_request_template.md` を更新する。
- `tests/git-policy.test.mjs` を追加し `tests/run-all.mjs` に登録する。
- `ISS-0009-FEATURE` の決定事項:
  - 是正1（Option A）: GitHub `default_branch` は `master` を維持する（確認済み）。
  - 是正2（Option B）: ソロ運用のブランチ保護は必須ステータスチェック（`pre-review-sync`）と force push / 削除禁止のみを有効化する。
  - パラメーター1（Option A）: `squash_merge_commit_message` は `COMMIT_MESSAGES` を維持し、squash を非推奨・マージコミットを推奨する。
  - パラメーター2（Option B）: マージコミット件名に `ISS-<NNNN>-<TYPE>` と `Change:` を含める。

## Capabilities

### New Capabilities

*（なし）*

### Modified Capabilities

- `cli-installer`: `--base-branch` 初期化オプション、`git` 設定の永続化/バリデーション、`pr-scope` / `loop init` の設定駆動ベースブランチデフォルト、生成 `openspec/config.yaml` と `AGENTS.md` への指針反映を追加する。
- `pre-review-sync`: `docs/git-policy.md`、`AGENTS.md`、`CLAUDE.md`、`.github/pull_request_template.md` にベースブランチ設定・マージコミット推奨・件名形式・ソロ/チーム保護方針を文書化する。

## Impact

- 変更: `src/config.js`, `src/cli.js`, `src/installer.js`, `src/pr-scope.js`, `src/loop.js`, `ai-ddd.config.json`, `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `.github/pull_request_template.md`, `tests/run-all.mjs`。
- 新規: `docs/git-policy.md`, `docs/git-policy.ja.md`, `tests/git-policy.test.mjs`。
- 依存関係の追加なし。ライブの GitHub ブランチ保護設定は自動変更せず、人間バッチレビューのアクション項目として記録する。
