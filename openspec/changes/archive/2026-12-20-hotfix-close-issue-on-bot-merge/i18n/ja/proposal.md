<!-- ai-ddd-translation: source=../../proposal.md sha256=ab1ccb2fdd579477907616ddf1ddf77f99b00905240e4f55618c4af5c0ec6f12 locale=ja -->

# 提案
Issue: ISS-0037-HOTFIX

## 背景（Why）
PR #35 が `master` にマージされた際、`.github/workflows/post-merge-close.yml` は変更の archive、`ISS-0034-FEATURE.md` の `done` 化、`.ja.md` 再刻印、`docs/roadmap*.md` 更新、`Closes #34` 付き PR #36 の作成とマージまで成功した。しかし、GitHub は `GITHUB_TOKEN`（`app/github-actions`）によるマージでは `Closes #N` の自動クローズを発火しないため、Issue #34 が `OPEN` のまま残った。

## 変更内容（What Changes）
- `.github/workflows/post-merge-close.yml` を更新し、後続 PR の `master` マージが確認された直後に `githubIssueNumbers` の全件に対して `gh issue close` を明示実行する。
- `openspec/specs/post-merge-close/spec.md` および `spec.ja.md` を更新し、bot マージ後の明示的な Issue クローズを要件化する。

## ケイパビリティ

### 新規ケイパビリティ
なし。

### 変更ケイパビリティ
- `post-merge-close`: `github-actions[bot]` による後続 PR マージ後に、紐づく GitHub Issue を `gh issue close` で明示クローズする。

## 影響範囲
- `.github/workflows/post-merge-close.yml`
- `openspec/specs/post-merge-close/spec.md`, `openspec/specs/post-merge-close/spec.ja.md`
