<!-- ai-ddd-translation: source=spec.md sha256=aa891299875a23ca4fa38779707e5d10b1a7b771b67e5ace1fd9e36e87568eba locale=ja -->

# pre-review-sync 仕様

## 目的

レビュー依頼前に base ブランチの最新変更を取り込み、生成 roadmap の再生成と鮮度検査を機械的に担保する。

## 要件

### Requirement: CI pre-review gate
リポジトリは、pull request 時に base ブランチを取り込み、`ai-ddd roadmap --check --base <ref>`、roadmap の再生成と差分検査、`npm test`、`npm run verify:examples` を実行する GitHub Actions ワークフローを持たなければならない（MUST）。同期漏れ、生成物の陳腐化、またはテスト失敗がある場合、ワークフローは失敗しなければならない（MUST）。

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

### Requirement: Pre-review sync documentation
プロジェクトの文書（`AGENTS.md` / `CLAUDE.md` / `README.md`）は、レビュー依頼前に base ブランチを取り込み、`ai-ddd roadmap --write` で roadmap を再生成し、`ai-ddd roadmap --check --base <ref>` で検査する手順を記載しなければならない（MUST）。

#### Scenario: Author follows the documented step
- **GIVEN** レビュー依頼前の開発者
- **WHEN** 文書の手順に従う
- **THEN** base ブランチの取り込み、roadmap の再生成、`--base` 検査が実行できる
