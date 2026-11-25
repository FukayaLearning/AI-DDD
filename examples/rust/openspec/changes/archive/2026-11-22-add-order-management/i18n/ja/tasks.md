<!-- ai-ddd-translation: source=../../tasks.md sha256=d606c74f3fc9cf66ee4576c0df0bf26c6653e4a5f9188a784fb601ead6ac3b70 locale=ja -->

# タスク

## 1. 戦略文書とドメイン層 TDD（100% C1）

- [x] 1.1 `docs/domain/ubiquitous-language.md` と `context-map.md` を同期し、コアドメイン/汎用サブドメイン/共有カーネルの決定を記録する
- [x] 1.2 カプセル化された値オブジェクト、`Order::create`/`reconstitute`、同一性、イベント pull/clear、`DomainResult` の合計、エラー型分離、`version` を実装し、単体テストを整備する

## 2. インフラ層 3 分割 TDD（`drivers/` 以外 100% C1）

- [x] 2.1 純粋な `order_mapper`（イベント非永続化）と単体テストを実装する
- [x] 2.2 分岐なし `kv_driver.rs` と `http_driver.rs` を `src/infrastructure/drivers/` に実装する
- [x] 2.3 `DriverOrderRepository`（version 競合）、`InventoryGateway` / `PaymentGateway`（引当/解放、決済/返金）、`LoggingEventPublisher`、モックドライバ異常系テストを実装する

## 3. アプリケーション層シナリオ TDD（100% C1）

- [x] 3.1 `OrderApplicationService`、保存後の `DomainEventPublisher` 発行、補償、遷移後集約の使用、1-to-1 シナリオテストを実装する

## 4. プレゼンテーション層 Mock × Chromium TDD（100% C1）

- [x] 4.1 `can_confirm`/`can_cancel`、安全な入力解析、1〜5 明細フォームを備えた Web UI とブラウザテストを実装する

## 5. ガバナンスと結合検証

- [x] 5.1 `ai-ddd verify`、`ai-ddd trace --check`、バイナリ結合テストを実行する
