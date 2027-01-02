<!-- ai-ddd-translation: source=../../proposal.md sha256=65e733ebcd553bc404dd456484a24b1134af8a24cd228174fd4d0c148e4361a4 locale=ja -->

# Proposal
Issue: ISS-0057-FEATURE

## Why

複数の change を束ねる EPIC / release バッチブランチは通常の `1 PR = 1 change` 検査を通過できず、`post-merge-close` が複数変更をアーカイブするフォローアップ PR も `pr-scope` に拒否される。また現在の post-merge クローズはレビューモードに関係なく自動マージを試みる。GitFlow のブランチ役割（`develop` -> `release` -> ベースブランチ）、明示的で監査可能なバッチ例外、モード連動のフォローアップマージ、feature ごとの `openspec sync` タイミングを定義し、通常 PR を弱めずに HOTL/HOOTL ループを安全化する。

## What Changes

- `src/config.js` とルート `ai-ddd.config.json` の `git` 設定に `branchStrategy`、`integrationBranch`、`batchBranchPatterns`、`finalReviewUnit`、`postMergeFollowupMerge`、`hootlMergePolicy` を追加する。
- `src/pr-scope.js` / `src/cli.js` に `matchesBranchPattern`、`extractBatchMetadataFromPrBody`、`--head`、`--batch-label` を追加し、許可リスト＋明示マーカー/ラベル時のバッチ例外（`[Batch Branch Scope]` および情報サマリー `[Batch PR Size Summary]`）と `chore/close-issue-*` 複数アーカイブ例外を実装する。
- `src/post-merge.js` に `detectReviewMode` とモード別 `followupMergePolicy` を追加し、`.github/workflows/post-merge-close.yml` と `.github/workflows/pr-check.yml` を連動させる。
- `docs/git-policy.md`（＋ `.ja.md`）および `skills/loop-hotl/SKILL.md` / `skills/loop-hootl/SKILL.md`（ルート＋4 example 同期）を更新する。

## Capabilities

### New Capabilities

*（なし）*

### Modified Capabilities

- `pr-scope-check`
- `post-merge-close`
- `loop-engineering`

## Impact

- 変更: `src/config.js`, `src/pr-scope.js`, `src/post-merge.js`, `src/cli.js`, `ai-ddd.config.json`, `.github/workflows/pr-check.yml`, `.github/workflows/post-merge-close.yml`, `docs/git-policy.md`, `docs/git-policy.ja.md`, `skills/loop-hotl/SKILL.md`, `skills/loop-hootl/SKILL.md`（ルート＋4 example）、`tests/pr-scope.test.mjs`, `tests/post-merge.test.mjs`。
