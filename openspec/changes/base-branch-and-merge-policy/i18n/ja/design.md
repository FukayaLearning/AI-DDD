<!-- ai-ddd-translation: source=../../design.md sha256=256b7aac00ed04d46687b6df3b1a201e1420495a3e808b5c1b78f28b83c07e13 locale=ja -->

# Design

## Context
[proposal.md](./proposal.md) および `ISS-0009-FEATURE` を参照。現在 `src/config.js` に `git` 設定セクションはなく、`src/pr-scope.js` / `src/cli.js` は `master` をハードコードしており、`docs/git-policy.md` も存在しない。ライブ GitHub 確認では `default_branch: "master"`、`squash_merge_commit_message: "COMMIT_MESSAGES"`、`master` は未保護（HTTP 404）である。

## Goals / Non-Goals
- **Goals**: `ai-ddd.config.json` に `git.baseBranch`、`git.mergeMethod`、`git.mergeCommitSubjectFormat` を記録・検証し、`ai-ddd init` で `--base-branch` の対話/引数指定に対応させ、`pr-scope` / `loop init` で設定値を参照し、マージコミット方針とソロ/チーム保護手順を文書化する。
- **Non-Goals**: ライブ GitHub ブランチ保護設定の自動変更（ループ実行の人間アクション項目として記録）。GitFlow `develop` -> `release` ルールとバッチ例外（`ISS-0057-FEATURE` で扱う）。

## Decisions
1. **`ai-ddd.config.json` の Git 設定スキーマ**: `baseBranch`（既定 `"master"`）、`mergeMethod`（既定 `"merge"`）、`mergeCommitSubjectFormat`（既定 `"<summary> (ISS-<NNNN>-<TYPE>, Change: <change>)"`）。省略時は後方互換デフォルトを適用する。
2. **デフォルトブランチ検出**: `detectGitDefaultBranch(targetDir)` は `origin/HEAD`、次いでカレントブランチを確認し、Git 外や detached HEAD では `"master"` にフォールバックする。
3. **件名整形ヘルパー**: `formatMergeCommitSubject({ summary, issueId, change })` が `<summary> (<issueId>, Change: <change>)` を返す。
4. **ライブ保護変更の境界**: 自律セッションから GitHub ブランチ保護は変更せず、`docs/git-policy.md` にソロ向け `gh api` コマンドを明記し、`docs/loops/epic-loop-engineering/state.json` にリスク項目として記録する。
