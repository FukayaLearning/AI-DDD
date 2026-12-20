<!-- ai-ddd-translation: source=ISS-0037-HOTFIX.md sha256=853d37446127e21b1d022cc99a03af6fffd9ac7091119adea10c64f17222b9ac locale=ja -->

# ISS-0037-HOTFIX: マージ後パイプラインが bot マージ時に GitHub Issue を明示クローズする

## 要求

`github-actions[bot]` が自動後続 PR を `master` へマージしたとき、`.github/workflows/post-merge-close.yml` が紐づく GitHub Issue を確実にクローズするようにする。

## 課題

- PR #35 / 後続 PR #36 では、GitHub 側で `Closes #34` が正しく認識されていた（`closingIssuesReferences` に `#34` が存在）が、PR #36 のマージ実行者が `app/github-actions`（`GITHUB_TOKEN`）だった。
- GitHub の仕様上、`GITHUB_TOKEN` によるマージでは `Closes #N` の自動クローズが発火せず、`ISS-0034-FEATURE` が `done` 化・archive・ロードマップ更新済みでも Issue #34 が `OPEN` のまま残った。

## 期待する姿

- `gh pr merge` で後続 PR が `master` に即時マージ成功した後、`.github/workflows/post-merge-close.yml` が `githubIssueNumbers` の各 Issue 番号に対して `gh issue close` を明示実行する。
- `--auto` モードでマージ待機となる場合は、後続 PR 本文の `Closes #N` を維持しつつ警告ログを出す。
- 本 HOTFIX PR をマージすることで、Issue #37 が bot の明示クローズで閉じることを実機検証する（Issue #34 は本 HOTFIX PR 本文の `Closes #34` で閉じる）。

## パラメーター

* [x] 1. `github-actions[bot]` が後続 PR をマージした際に GitHub Issue をクローズする方法: 選択肢A（即時 `gh pr merge` 成功後に `gh issue close` を明示実行する）
  * [x] 選択肢A: `gh pr merge` の即時マージ成功後に、`githubIssueNumbers` の全件へ `gh issue close` を明示実行する(推奨:既存の `GITHUB_TOKEN` と `issues: write` 権限だけで完結し、追加シークレット不要のため)
  * [ ] 選択肢B: ワークフローの認証を PAT または GitHub App トークンへ切り替える(備考:シークレットの登録・ローテーション管理が必要になる)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/37
- 関連: https://github.com/FukayaLearning/AI-DDD/issues/34, https://github.com/FukayaLearning/AI-DDD/pull/36
- 合意日: 2026-12-20
