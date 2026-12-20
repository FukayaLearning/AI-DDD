<!-- ai-ddd-translation: source=../../design.md sha256=52ceb64dc2584e46ba1c7e70804d1b80222891fe36ec15711052e55432ca6a0a locale=ja -->

# 設計

## 背景
`proposal.md` および `ISS-0037-HOTFIX` を参照。PR #36 の `closingIssuesReferences` で `Closes #34` は認識されていたものの、マージ実行者が `app/github-actions`（`GITHUB_TOKEN`）であったため Issue #34 に `closed` イベントが発生しなかった。

## 決定事項
`.github/workflows/post-merge-close.yml` で `gh pr merge` の完了後に `gh pr view` で PR 状態が `MERGED` であることを確認し、`$RUNNER_TEMP/close-result.json` の `.githubIssueNumbers[]?` の全件に対して以下を実行する。
```sh
gh issue close "$ISSUE_NUM" --repo "$REPO" --comment "Closed by automated post-merge PR ${PR_URL} (for PR #${PR_NUMBER})."
```
これにより、失敗または `--auto` 待機中の PR で誤って Issue を閉じることを防ぎ、`GITHUB_TOKEN` でも確実に Issue をクローズできる。
