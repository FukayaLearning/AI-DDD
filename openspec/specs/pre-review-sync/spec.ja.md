<!-- ai-ddd-translation: source=spec.md sha256=7ea8905ef8178da051c43db7296fbb05e7739a4f6016f494002fb1cad79720cf locale=ja -->

# pre-review-sync 仕様

## 目的

レビュー依頼前に base ブランチの最新変更を取り込み、生成 roadmap の再生成と鮮度検査を機械的に担保する。

## 要件

### Requirement: CI pre-review gate
リポジトリは、pull request 時（`opened`、`synchronize`、`reopened`、`labeled`、`unlabeled`、`edited`）に base ブランチを取り込み、`ai-ddd roadmap --check --base <ref>`、`ai-ddd pr-scope --target . --base origin/<base>`（`review:exception` ラベルおよび PR 本文の検査付き）、roadmap の再生成と差分検査、`npm test -- --require-all`、`npm run verify:examples` を実行する GitHub Actions ワークフローを持たなければならない（MUST）。同期漏れ、例外のない複数変更、生成物の陳腐化、またはテスト失敗がある場合、ワークフローは失敗しなければならない（MUST）。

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

### Requirement: Pre-review sync documentation
プロジェクトの文書（`AGENTS.md` / `CLAUDE.md` / `README.md` / `.github/pull_request_template.md`）は、レビュー依頼前に base ブランチを取り込み、`ai-ddd roadmap --write` で roadmap を再生成し、`ai-ddd roadmap --check --base <ref>` および `ai-ddd pr-scope --target . --base <ref>` で検査し、`1 PR = 1 変更` と `review:exception` の例外手続きに従う手順を記載しなければならない（MUST）。

#### Scenario: Author follows the documented step
- **GIVEN** レビュー依頼前の開発者
- **WHEN** 文書の手順に従う
- **THEN** base ブランチの取り込み、roadmap の再生成、`--base` 付きの roadmap および PR スコープ検査が実行できる

#### Scenario: Author documents a multi-change exception
- **GIVEN** 密結合な 2 つの OpenSpec 変更に触れざるを得ない PR を作成する開発者
- **WHEN** 文書化された例外手続きに従う
- **THEN** PR テンプレートの `## Exception Reason` に理由を記載し、`review:exception` ラベルを付与する
