# Tasks

## 1. `ddd-driven` スキーマ v4 と配布スキルの更新

- [x] 1.1 `schemas/ddd-driven/schema.yaml` を `version: 4` に更新し、`design.md` テンプレートへ集約カプセル化・Factory 生成/再構築分離・Entity 同一性・値オブジェクト自己検証・ドメインイベントライフサイクル・集約横断の補償/結果整合・Core Domain/Distillation の節を追加し、`spec.md` instruction に実装詳細排除規約を追加し、`tasks.md` テンプレートにモデル整合性 TDD を追加する
- [x] 1.2 `skills/ddd-workflow/SKILL.md` および `.agents/`・`.claude/`・`.github/`・`.hermes/` 配下の配布スキルを更新し、Shared Kernel の定義修正、1 Repository = 1 Bounded Context がプラットフォーム規約である旨、戦略的蒸留、モデル整合性規約を反映する
- [x] 1.3 [verify] `openspec schema validate ddd-driven` を実行し、スキーマと 5 テンプレートが有効であることを確認する

## 2. `ai-ddd verify` / `ai-ddd trace` のモデル整合性検証

- [x] 2.1 `src/verifier.js` に集約/値オブジェクトのカプセル化、ドメインイベントライフサイクル、ユビキタス言語と識別子の一致の静的検証を追加し、誤検知を設定で無効化できるようにする
- [x] 2.2 `src/tracer.js` に Scenario ↔ Application UseCase の 1-to-1 対応検証を追加し、`UT-` ケースが複数 Scenario を参照する場合の違反を報告する
- [x] 2.3 [verify] `tests/` 配下のプラットフォーム単体テストに、新規検証の正常系・異常系ケースを追加し、`npm test` で通過することを確認する

## 3. TypeScript リファレンス実装のモデル整合性強化

- [x] 3.1 ドメイン層を更新する: 値オブジェクトをブランド型またはクラス化して構造的偽造を防ぎ、`Order.create` と `Order.reconstitute` を分離し、`equals` を `OrderId` で実装し、`pullEvents` / `clearEvents` を追加し、`totalAmount` を `Result` 化し、`DomainError` と `InfrastructureError` を分離し、`version` を追加する。対応する `UT-` テストを先に書き、100% C1 coverage を確認する
- [x] 3.2 アプリケーション層を更新する: `DomainEventPublisher` ポートを追加し、`save` 成功後の発行とイベントクリアを実装し、確定/取消で遷移後の集約を使用し、`releaseStock` / `refund` による補償と冪等キーを実装する。Scenario ごとの 1-to-1 `UT-` テストを追加する
- [x] 3.3 インフラストラクチャ層を更新する: マッパーからイベント永続化を除去し、`reconstitute` を使用し、`version` を含むレコードと競合検出を実装し、`LoggingEventPublisher` と補償用 gateway メソッドを追加する。モックドライバで異常系を含む `UT-` テストを追加する
- [x] 3.4 Presentation 層を更新する: `canConfirm` / `canCancel` を参照し、入力解析の失敗を `Result` チャネルに乗せ、1〜5 明細の動的フォームを実装する。Mock × Playwright のブラウザテストを更新し、100% C1 coverage を確認する
- [x] 3.5 [verify] `docs/domain/ubiquitous-language.md`・`context-map.md`・仕様・設計・トレーサビリティ・アーカイブ（`test-plan.md`、`REQ-`/`SCN-` ID、`i18n/ja/`）を更新し、`ai-ddd verify --target examples/typescript` と `ai-ddd trace --target examples/typescript --check` および全テストを通過させる

## 4. Python リファレンス実装のモデル整合性強化

- [x] 4.1 ドメイン層を更新する: 値オブジェクトの `__post_init__` 検証と通貨の実行時検証、`Order.create` / `reconstitute` の分離、`__eq__` の `OrderId` 限定、`pull_events` / `clear_events`、`total_amount` の `Result` 化、エラー型分離、`version` 追加を実装し、`UT-` テストと 100% C1 coverage を確認する
- [x] 4.2 アプリケーション層を更新する: `DomainEventPublisher` ポート、`save` 後の発行とクリア、遷移後の集約使用、`release_stock` / `refund` 補償、冪等キーを実装し、Scenario ごとの 1-to-1 `UT-` テストを追加する
- [x] 4.3 インフラストラクチャ層を更新する: イベント永続化の除去、`reconstitute` 使用、`version` と競合検出、`LoggingEventPublisher`、補償 gateway を実装し、モックドライバの異常系 `UT-` テストを追加する
- [x] 4.4 Presentation 層を更新する: `can_confirm` / `can_cancel`、安全な入力解析（`KeyError`/`ValueError` を 500 にしない）、1〜5 明細の動的フォームを実装し、ブラウザテストと 100% C1 coverage を確認する
- [x] 4.5 [verify] ドメイン文書・仕様・設計・トレーサビリティ・アーカイブを更新し、`ai-ddd verify --target examples/python` と `trace --check` および全テストを通過させる

## 5. Go リファレンス実装のモデル整合性強化

- [x] 5.1 ドメイン層を更新する: 集約・値オブジェクトのフィールド非公開化とアクセサ、`NewOrder` / `RehydrateOrder` の分離、`Equals` の `OrderId` 限定、`PullEvents` / `ClearEvents`、`TotalAmount` の `Result` 化、エラー型分離、`Version` 追加を実装し、`UT-` テストと 100% C1 coverage を確認する
- [x] 5.2 アプリケーション層を更新する: `DomainEventPublisher` ポート、`Save` 後の発行とクリア、遷移後の集約使用、`ReleaseStock` / `Refund` 補償、冪等キーを実装し、Scenario ごとの 1-to-1 `UT-` テストを追加する
- [x] 5.3 インフラストラクチャ層を更新する: イベント永続化の除去、`RehydrateOrder` 使用、`Version` と競合検出、`LoggingEventPublisher`、補償 gateway を実装し、モックドライバの異常系 `UT-` テストを追加する
- [x] 5.4 Presentation 層を更新する: `CanConfirm` / `CanCancel`、入力解析エラーの `Result` 化、1〜5 明細の動的フォームを実装し、ブラウザテストと 100% C1 coverage を確認する
- [x] 5.5 [verify] ドメイン文書・仕様・設計・トレーサビリティ・アーカイブを更新し、`ai-ddd verify --target examples/go` と `trace --check` および全テストを通過させる

## 6. Rust リファレンス実装のモデル整合性強化

- [x] 6.1 ドメイン層を更新する: 集約・値オブジェクトのフィールド非公開化とアクセサ、`Order::create` / `Order::reconstitute` の分離、`PartialEq` の `id` 限定、`pull_events` / `clear_events`、`total_amount` の `DomainResult` 化、エラー型分離、`version` 追加を実装し、`UT-` テストと 100% C1 coverage を確認する
- [x] 6.2 アプリケーション層を更新する: `DomainEventPublisher` ポート、`save` 後の発行とクリア、遷移後の集約使用、`release_stock` / `refund` 補償、冪等キーを実装し、Scenario ごとの 1-to-1 `UT-` テストを追加する
- [x] 6.3 インフラストラクチャ層を更新する: イベント永続化の除去、`reconstitute` 使用、`version` と競合検出、`LoggingEventPublisher`、補償 gateway を実装し、モックドライバの異常系 `UT-` テストを追加する
- [x] 6.4 Presentation 層を更新する: `can_confirm` / `can_cancel`、安全な入力解析（通貨の無言補正を廃止）、1〜5 明細の動的フォームを実装し、ブラウザテストと 100% C1 coverage を確認する
- [x] 6.5 [verify] ドメイン文書・仕様・設計・トレーサビリティ・アーカイブを更新し、`ai-ddd verify --target examples/rust` と `trace --check` および全テストを通過させる

## 7. プラットフォーム文書・アーカイブ整合と全体検証

- [x] 7.1 `README.md` のレイヤ構成・schema バージョン表記を実体（`version: 4`、`application/{services,ports,dtos}`、`infrastructure/{repositories,gateways,mappers,drivers}`）に合わせ、1 Repository = 1 Bounded Context がプラットフォーム規約である旨を明記する
- [x] 7.2 4 言語のアーカイブ済み変更に `test-plan.md`、`REQ-`/`SCN-` ID、`i18n/ja/` を追補し、現行 schema v4 に適合させる（参照教材の整備であり、本番履歴の改変ではない）
- [x] 7.3 [verify] 各実装の `openspec/schemas/ddd-driven/` コピーをルートと同期し、`npm run verify:examples` でドリフトがないことを確認する
- [x] 7.4 [verify] `npm test` と `npm run verify:examples` を実行し、全スイート・全リファレンス実装・トレーサビリティ・翻訳検証がエラーなしで通過することを確認する

## 8. 検証証跡（evidence）規約とバックフィル

- [x] 8.1 [verify] `ddd-driven` schema・`templates/tasks.md`・`templates/design.md`・`ddd-workflow` スキルと配布コピーに `[verify]` タグと `evidence/<task-id>/`（`README.md`、`check.sh`/`result.txt`、または `review.md`）の規約を追加し、ルート `openspec/config.yaml` の `rules.tasks` と `operations.apply.guidance` に同じ規約を追加する。`openspec schema validate ddd-driven` と `npm run verify:examples` のドリフト検査で確認する。証跡は `evidence/8.1/` に置く
- [x] 8.2 [verify] `ai-ddd evidence --check [--change <name>] [--target <dir>] [--json]` を `src/evidence.js` と `src/cli.js` に実装し、`tests/evidence.test.mjs` を追加して `tests/run-all.mjs` に組み込む。`[verify]` タスクの `README.md` と `check.sh`/`result.txt` または `review.md` の欠落、`README.md` の `Task:`/`Commit:`/`Files:`/`Result:` ラベル欠落、アーカイブ除外を検証する。証跡は `evidence/8.2/` に置く
- [x] 8.3 [verify] 既存の実行可能な検証タスク `1.3`、`2.3`、`7.3`、`7.4` に `README.md`・`check.sh`・`result.txt` をバックフィルする。`README.md` には元のタスクコミット ID、確認ファイル、実行コマンド、終了コード、結果を記録する。証跡は `evidence/1.3/`、`evidence/2.3/`、`evidence/7.3/`、`evidence/7.4/` に置き、`evidence/8.3/` にバックフィル一覧を置く
- [x] 8.4 [verify] 既存の文脈検証を含むタスク `3.5`、`4.5`、`5.5`、`6.5` に `review.md` をバックフィルする。仕様の実装詳細漏れ、UL と識別子の一致、アーカイブ構成、`REQ-`/`SCN-` ID、`i18n/ja/` の有無を観点ごとに対象ファイルと期待・実測・判定で記録し、可能な検査は `grep -nE` の再現コマンドを併記する。Go コンパイラ不在の `5.5` は `SKIP` と理由を明記する。証跡は `evidence/3.5/`、`evidence/4.5/`、`evidence/5.5/`、`evidence/6.5/` に置き、`evidence/8.4/` にバックフィル一覧を置く
- [x] 8.5 [verify] `evidence/index.md` に全 `[verify]` タスクのタスクコミット、確認ファイル、証跡パス、判定を集約し、`ai-ddd evidence --check --change strengthen-ddd-model-integrity` と `openspec validate strengthen-ddd-model-integrity --strict` を実行して結果を `evidence/8.5/` に記録する
