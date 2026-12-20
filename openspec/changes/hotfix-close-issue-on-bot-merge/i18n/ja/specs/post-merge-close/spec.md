<!-- ai-ddd-translation: source=../../../../specs/post-merge-close/spec.md sha256=a21b09ce559f4d2049ab742148898f805c420c586a05a04e46d454b0b35a87c1 locale=ja -->

# 仕様差分（Spec Delta）

## MODIFIED Requirements

### Requirement: マージ後の GitHub Actions 後続 PR パイプライン
リポジトリは `pull_request`（`types: [closed]`, `branches: [master]`）かつ `merged == true` で起動し、`chore/close-issue-*` ブランチをスキップする `.github/workflows/post-merge-close.yml` を備えなければならない。`ai-ddd roadmap --close` が差分を生んだ場合、ワークフローは `roadmap --check` と `verify` で検証し、`chore/close-issue-pr-<PR_NUMBER>` にコミットし、クローズ対象の各 GitHub Issue 番号について `Closes #<N>` を含む `master` 向け後続 PR を作成し、`allow_auto_merge` が `true` なら `--auto` で（未保護なら直接）マージしなければならない。後続 PR の状態が `MERGED` と確認された場合、`GITHUB_TOKEN` によるマージでは `Closes #N` の自動クローズが発火しないため、ワークフローは `githubIssueNumbers` の全件に対して `gh issue close` を明示実行しなければならない。

#### Scenario: マージ後ワークフローが検証済みの後続 PR を作成する
- **GIVEN** `ISS-0034-FEATURE` に紐づく PR が `master` へマージされる
- **WHEN** `.github/workflows/post-merge-close.yml` が実行される
- **THEN** `ai-ddd roadmap --close` と各種チェックを実行し、`chore/close-issue-pr-<N>` を push し、`Closes #34` を含む後続 PR を作成する

#### Scenario: bot マージ済みの後続 PR が紐づく GitHub Issue を明示クローズする
- **GIVEN** `github-actions[bot]` により後続 PR が `MERGED` と確認される
- **WHEN** `.github/workflows/post-merge-close.yml` のマージステップが完了する
- **THEN** `githubIssueNumbers` の各 Issue 番号に対して `gh issue close` を明示実行する
