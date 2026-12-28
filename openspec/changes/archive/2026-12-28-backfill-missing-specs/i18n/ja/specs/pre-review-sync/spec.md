<!-- ai-ddd-translation: source=../../../../specs/pre-review-sync/spec.md sha256=557a156b9bd64e4c13832ee678a3fd37cd039b1a055056d7b04ed63b29df75b7 locale=ja -->

# Spec Delta

## MODIFIED Requirements

### Requirement: CI pre-review gate
リポジトリは、pull request 時に base ブランチを取り込み、`ai-ddd roadmap --check --base <ref>`、`ai-ddd glossary --check --target .`、`ai-ddd verify --target .`、roadmap の再生成と差分検査、`npm test -- --require-all`、`npm run verify:examples` を実行する GitHub Actions ワークフローを持たなければならない（MUST）。同期漏れ、生成物の陳腐化、必須ツールチェーンの欠落、またはテスト失敗がある場合、ワークフローは失敗しなければならない（MUST）。

#### Scenario: Stale roadmap fails the gate
- **GIVEN** PR ブランチで `docs/issues/` が変更されているが `docs/roadmap.md` が再生成されていない
- **WHEN** PR の CI が `ai-ddd roadmap --write` を実行して差分を検査する
- **THEN** ワークフローは失敗し、再生成が必要であることを報告する

#### Scenario: Branch behind the base fails the gate
- **GIVEN** PR ブランチが base ブランチの最新コミットを含んでいない
- **WHEN** PR の CI が `ai-ddd roadmap --check --base origin/<base>` を実行する
- **THEN** ワークフローは失敗し、base ブランチの取り込みが必要であることを報告する

#### Scenario: Up-to-date branch passes the gate
- **GIVEN** PR ブランチが base ブランチを含み、roadmap が最新である
- **WHEN** PR の CI が検査を実行する
- **THEN** ワークフローは成功する

#### Scenario: Missing required toolchain fails CI tests
- **GIVEN** CI 実行環境に必須の検証ツールチェーン（Go や Playwright Chromium など）が欠けている
- **WHEN** PR の CI が `npm test -- --require-all` を実行する
- **THEN** テストランナーは終了コード 1 で失敗し、欠落した必須ツールチェーンを報告する

### Requirement: Pre-review sync documentation
プロジェクトの文書（`AGENTS.md` / `CLAUDE.md` / `README.md`）は、レビュー依頼前に base ブランチを取り込み、`ai-ddd roadmap --write` で roadmap を再生成し、`ai-ddd roadmap --check --base <ref>` で検査し、`ai-ddd doctor` でローカルツールチェーンを点検し、`npm test -- --require-all` で CI 同等のローカルテストを実行する手順を記載しなければならない（MUST）。

#### Scenario: Author follows the documented step
- **GIVEN** レビュー依頼前の開発者
- **WHEN** 文書の手順に従う
- **THEN** base ブランチの取り込み、roadmap の再生成、`--base` 検査が実行できる

#### Scenario: Author verifies local toolchains before CI
- **GIVEN** PR 作成前にローカル検証を準備する開発者
- **WHEN** 文書化されたツールチェーン検証手順に従う
- **THEN** `ai-ddd doctor` と `npm test -- --require-all` を実行して CI と同等の検証範囲を確認できる

## ADDED Requirements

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
