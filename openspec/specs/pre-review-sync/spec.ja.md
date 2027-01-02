<!-- ai-ddd-translation: source=spec.md sha256=bc4ae1911cacf965c6de932ffb6f466bf68b7b5c2b280b81a76180e25e396a49 locale=ja -->

# pre-review-sync 仕様

## 目的

レビュー依頼前に base ブランチの最新変更を取り込み、生成 roadmap の再生成と鮮度検査を機械的に担保する。

## 要件

### Requirement: CI pre-review gate
リポジトリは、pull request 時（`opened`、`synchronize`、`reopened`、`labeled`、`unlabeled`、`edited`）に base ブランチを取り込み、`ai-ddd roadmap --check --base <ref>`、`ai-ddd pr-scope`（`review:exception` ラベルおよび PR 本文の検査付き）、`ai-ddd glossary --check`、`ai-ddd verify`、roadmap の再生成、`npm test -- --require-all`、`npm run verify:examples` を実行する GitHub Actions ワークフローを持たなければならない（MUST）。同期漏れ、例外のない複数変更、生成物の陳腐化、必須ツールチェーンの欠落、またはテスト失敗がある場合、ワークフローは失敗しなければならない（MUST）。

#### Scenario: Stale roadmap fails the gate
- **GIVEN** PR ブランチで `docs/issues/` が変更されているが `docs/roadmap.md` が再生成されていない
- **WHEN** PR の CI が `ai-ddd roadmap --write` を実行して差分を検査する
- **THEN** ワークフローは失敗し、再生成が必要であることを報告する

#### Scenario: Branch behind the base fails the gate
- **GIVEN** PR ブランチが base ブランチの最新コミットを含んでいない
- **WHEN** PR の CI が `ai-ddd roadmap --check --base origin/<base>` を実行する
- **THEN** ワークフローは失敗し、base ブランチの取り込みが必要であることを報告する

#### Scenario: Multiple OpenSpec changes without exception fail the gate
- **GIVEN** `review:exception` ラベルと PR 本文の例外理由の双方を持たずに 2 件以上の異なる OpenSpec 変更を修正する PR ブランチ
- **WHEN** PR の CI が `ai-ddd pr-scope --target . --base origin/<base>` を実行する
- **THEN** ワークフローは失敗し、`[Multiple Changes]` を報告する

#### Scenario: Multiple OpenSpec changes with review:exception label and PR body reason pass the gate
- **GIVEN** `review:exception` ラベルと `## Exception Reason` 配下の非プレースホルダー理由を持ち、2 件以上の異なる OpenSpec 変更を修正する PR ブランチ
- **WHEN** PR の CI が `ai-ddd pr-scope --target . --base origin/<base> --allow-multiple --pr-body-file <file>` を実行する
- **THEN** PR スコープ検査ステップは成功し、`[Multiple Changes Exception]` を出力する

#### Scenario: Up-to-date branch passes the gate
- **GIVEN** PR ブランチが base ブランチを含み、単一の OpenSpec 変更に収まっている（または有効な例外を持つ）かつ roadmap が最新である
- **WHEN** PR の CI が検査を実行する
- **THEN** ワークフローは成功する

#### Scenario: Missing required toolchain fails CI tests
- **GIVEN** CI 実行環境に必須の検証ツールチェーン（Go や Playwright Chromium など）が欠けている
- **WHEN** PR の CI が `npm test -- --require-all` を実行する
- **THEN** テストランナーは終了コード 1 で失敗し、欠落した必須ツールチェーンを報告する

### Requirement: Pre-review sync documentation
プロジェクトの文書（`AGENTS.md` / `CLAUDE.md` / `README.md` / `.github/pull_request_template.md`）は、レビュー依頼前に base ブランチを取り込み、`ai-ddd roadmap --write` で roadmap を再生成し、`roadmap --check --base <ref>` および `pr-scope --target . --base <ref>` で検査し、`1 PR = 1 変更` と `review:exception` の例外手続きに従い、`ai-ddd doctor` でツールチェーンを点検し、`npm test -- --require-all` を実行する手順を記載しなければならない（MUST）。

#### Scenario: Author follows the documented step
- **GIVEN** レビュー依頼前の開発者
- **WHEN** 文書の手順に従う
- **THEN** base ブランチの取り込み、roadmap の再生成、`--base` 付きの roadmap および PR スコープ検査が実行できる

#### Scenario: Author documents a multi-change exception
- **GIVEN** 密結合な 2 つの OpenSpec 変更に触れざるを得ない PR を作成する開発者
- **WHEN** 文書化された例外手続きに従う
- **THEN** PR テンプレートの `## Exception Reason` に理由を記載し、`review:exception` ラベルを付与する

#### Scenario: Author verifies local toolchains before CI
- **GIVEN** PR 作成前にローカル検証を準備する開発者
- **WHEN** 文書化されたツールチェーン検証手順に従う
- **THEN** `ai-ddd doctor` と `npm test -- --require-all` を実行して CI と同等の検証範囲を確認できる

### Requirement: Generated artifact diff noise reduction in pull requests
リポジトリは、ルートの `.gitattributes` で決定論的生成物（`docs/roadmap.md`、`docs/roadmap.ja.md`、`docs/traceability/matrix.md`、`examples/*/docs/traceability/matrix.md`）に `linguist-generated=true` を設定し、手翻訳ファイルは（決定論的に生成される `docs/roadmap.ja.md` を除き）折りたたまない状態を維持しなければならない（MUST）。生成物は編集禁止ヘッダを保持しなければならず（MUST）、`.github/pull_request_template.md` は折りたたみ対象とレビュー手順を説明しなければならない（MUST）。

#### Scenario: Deterministic generated artifacts are marked linguist-generated
- **GIVEN** リポジトリルートの `.gitattributes`
- **WHEN** `docs/roadmap.md`、`docs/roadmap.ja.md`、`docs/traceability/matrix.md`、`examples/typescript/docs/traceability/matrix.md` に対して `git check-attr linguist-generated` を実行する
- **THEN** 各パスが `linguist-generated: true` を返す

#### Scenario: Hand-translated files remain visible in PR diffs
- **GIVEN** リポジトリルートの `.gitattributes`
- **WHEN** `README.ja.md`、`docs/issues/ISS-0023-CHORE.ja.md`、または `openspec/specs/pre-review-sync/spec.ja.md` に対して `git check-attr linguist-generated` を実行する
- **THEN** 各パスが `linguist-generated: unspecified` を返し、GitHub PR 差分で人間レビューのため展開表示されたままになる

#### Scenario: Pull request template guides reviewers on collapsed generated diffs
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** コントリビュータが pull request を作成する
- **THEN** テンプレートには `.gitattributes` で生成物が折りたたまれる旨、翻訳ファイルが人間レビューのため表示されたままになる旨、および検証コマンド一覧が記載されている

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

### Requirement: Artifact completeness checks in pre-review CI workflow
`.github/workflows/pr-check.yml` は `ai-ddd verify --profile docs --target .`、`ai-ddd evidence --check --target .`、アクティブ変更の `openspec validate --strict`（0 件時はスキップログ）、`openspec validate --specs`、`diff -u AGENTS.md CLAUDE.md`、および example のトレーサビリティ鮮度検査を実行しなければならない（MUST）。

#### Scenario: Pre-review CI workflow executes completeness checks
- **GIVEN** `.github/workflows/pr-check.yml`
- **WHEN** ワークフロー定義を検査する
- **THEN** 上記のすべての完全性検査ステップが含まれている

### Requirement: PR template references review guide and human checklist
`.github/pull_request_template.md` は `Issue`、`Change`、`Base Branch`、`Mode`、`Review-Unit` のプレースホルダー、`docs/reviews/<change>/guide.md` および `evidence/index.md` への参照、推奨の読む順番、機械検査を CI へ委任する人間向けレビューチェックリストを含まなければならない（MUST）。

#### Scenario: PR template carries review guide and metadata fields
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** テンプレートを検査したとき
- **THEN** `Issue`、`Change`、`Base Branch`、`Mode`、`Review-Unit`、`guide.md`、`evidence/index.md`、読む順番、人間向けチェックリストが含まれる
