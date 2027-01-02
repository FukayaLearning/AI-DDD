<!-- ai-ddd-translation: source=../../../../specs/pre-review-sync/spec.md sha256=ea8c1fca497b8012651170be4c48103b93982eb6eff0c9e374a8a97e6c7e1bd5 locale=ja -->

# Spec Delta

## ADDED Requirements

### Requirement: Merge commit policy and solo branch protection documentation
リポジトリは `docs/git-policy.md`（およびスタンプ済み `docs/git-policy.ja.md`）を提供し、設定済みベースブランチ、マージコミット推奨（`COMMIT_MESSAGES`、squash はコミットの `author` からマージ実行者を失うため非推奨）、マージコミット件名形式（`<summary> (ISS-<NNNN>-<TYPE>, Change: <change>)`）、およびソロ/チームのブランチ保護方針（`pre-review-sync` 必須チェック、force push・削除禁止）を文書化しなければならない（MUST）。`AGENTS.md`、`CLAUDE.md`、`.github/pull_request_template.md` はこの方針を参照しなければならない（MUST）。

#### Scenario: Git policy documents merge traceability and solo protection
- **GIVEN** リポジトリ内の `docs/git-policy.md` と `docs/git-policy.ja.md`
- **WHEN** 文書を検査し `ai-ddd verify --target .` を実行する
- **THEN** 両方にマージ実行者トレーサビリティ、`COMMIT_MESSAGES`、`ISS-...` + `Change:` 件名形式、ソロ向け `gh api` ブランチ保護手順が記載され、翻訳検査が成功する

#### Scenario: Pull request template surfaces base branch and merge subject guidance
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** コントリビューターが PR を開く
- **THEN** テンプレートにベースブランチ参照と `ISS-<NNNN>-<TYPE>` / `Change: <change>` に沿ったマージコミット件名の案内が含まれる
