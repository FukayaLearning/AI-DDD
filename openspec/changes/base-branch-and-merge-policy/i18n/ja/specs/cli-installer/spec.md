<!-- ai-ddd-translation: source=../../../../specs/cli-installer/spec.md sha256=516e0edbc56755c7b1466bb9cb284a9ddb18a59e510a3286301a8d1934d4fee8 locale=ja -->

# Spec Delta

## ADDED Requirements

### Requirement: Base branch initialization and Git policy configuration
`ai-ddd init` は `--base-branch <name>` を受け付け（対話時は検出された Git デフォルトブランチを使用し、Git 外では `master` へフォールバック）、`ai-ddd.config.json` に `git: { baseBranch, mergeMethod, mergeCommitSubjectFormat }` を永続化しなければならない（SHALL）。`loadProjectConfig` は `git` 省略時に後方互換デフォルトを提供しつつ、`git.baseBranch` と `git.mergeMethod`（`merge`、`squash`、`rebase`）を検証しなければならない（MUST）。

#### Scenario: Non-interactive init persists explicit base branch
- **GIVEN** `ai-ddd init --base-branch main --yes` で初期化された対象ディレクトリ
- **WHEN** `ai-ddd.config.json` が読み込まれる
- **THEN** `config.git.baseBranch` は `"main"`、`config.git.mergeMethod` は `"merge"`、件名形式には `ISS-<NNNN>-<TYPE>` と `Change: <change>` が含まれる

#### Scenario: Invalid base branch or merge method is rejected
- **GIVEN** `--base-branch "bad branch"` または `git.mergeMethod: "fast-forward"` を持つ `ai-ddd.config.json`
- **WHEN** `ai-ddd init` または `loadProjectConfig` が実行される
- **THEN** 明確なエラーメッセージでバリデーションが失敗する

#### Scenario: Existing config without git section keeps safe defaults
- **GIVEN** `git` フィールドを持たない既存の `ai-ddd.config.json`
- **WHEN** `loadProjectConfig` が解析する
- **THEN** `config.git.baseBranch` は `"master"`、`config.git.mergeMethod` は `"merge"` をデフォルトとする

### Requirement: Config-driven base branch defaults across CLI commands
`ai-ddd pr-scope` と `ai-ddd loop init` は `--base` 省略時に `config.git.baseBranch` をデフォルトとし（`pr-scope` は `origin/<baseBranch>`、`loop init` は `<baseBranch>`）、設定未存在時は `master` へフォールバックしなければならない（SHALL）。生成された `openspec/config.yaml` と `AGENTS.md` は設定済みベースブランチとマージコミット方針を記録しなければならない（MUST）。

#### Scenario: Loop init inherits configured base branch
- **GIVEN** `ai-ddd.config.json` で `git.baseBranch: "main"` を設定したリポジトリ
- **WHEN** `--base` なしで `ai-ddd loop init --run-id demo --mode HOTL --unit epic/demo` が実行される
- **THEN** `state.json` に `baseBranch: "main"` が記録される

#### Scenario: Generated AGENTS.md documents merge commit policy
- **GIVEN** `ai-ddd init --base-branch main --yes` で初期化されたプロジェクト
- **WHEN** 生成された `AGENTS.md` と `openspec/config.yaml` を検査する
- **THEN** どちらもベースブランチとして `main` を参照し、squash よりマージコミットを推奨し、`ISS-<NNNN>-<TYPE>` と `Change:` の件名規約を含む
