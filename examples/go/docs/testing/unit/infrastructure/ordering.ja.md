<!-- ai-ddd-translation: source=ordering.md sha256=94dc609dfe86671e0da0a912fd60ab22e48ec53e317d2decdbd8bdf4d5f9b216 locale=ja -->

# 単体試験仕様書 — infrastructure/mappers/order, infrastructure/repositories/order, infrastructure/gateways/{inventory,payment,events}

| ID | 設計要素 | 試験技法 | 入力 | 期待結果 | 根拠 | 自動試験 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-014` | `OrderMapper` | 同値分割 | 有効なレコード、version なしの旧レコード、不正なフィールド/version/status | `Ok(Order)` または `Err(REPOSITORY_ERROR)`、イベントは永続化しない | `SCN-ORD-001-02` | `internal/infrastructure/repositories/order/repository_test.go` |
| `UT-ORD-015` | `DriverOrderRepository` | モックドライバー（正常・未存在） | インメモリのモック KV ドライバー（`Save`・`FindById`・存在しないキー `ENOENT`） | `Ok` / `Err(ORDER_NOT_FOUND)`、version が増加する | `SCN-ORD-001-01` | `internal/infrastructure/repositories/order/repository_test.go` |
| `UT-ORD-016` | `DriverOrderRepository` | モックドライバー障害 | I/O エラーを返す、または壊れた JSON を返すドライバー | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `internal/infrastructure/repositories/order/repository_test.go` |
| `UT-ORD-017` | `InventoryGateway` 引当 | モック HTTP 応答 | HTTP 200 / HTTP 409 | `Ok` / `Err(INSUFFICIENT_STOCK)` | `SCN-ORD-002-03` | `internal/infrastructure/gateways/inventory/inventory_gateway_test.go` |
| `UT-ORD-018` | `InventoryGateway` 引当 | モック HTTP 障害 | HTTP 500 / ネットワークタイムアウト | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/infrastructure/gateways/inventory/inventory_gateway_test.go` |
| `UT-ORD-019` | `PaymentGateway` 決済 | モック HTTP 応答 | HTTP 200 / HTTP 402 | `Ok` / `Err(PAYMENT_DECLINED)` | `SCN-ORD-002-03` | `internal/infrastructure/gateways/payment/payment_gateway_test.go` |
| `UT-ORD-020` | `PaymentGateway` 決済 | モック HTTP 障害 | HTTP 503 / ネットワークタイムアウト | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/infrastructure/gateways/payment/payment_gateway_test.go` |
| `UT-ORD-061` | `InventoryGateway` 解放 | モック HTTP 応答 | HTTP 200 / HTTP 500 / タイムアウト | `Ok` / `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/infrastructure/gateways/inventory/inventory_gateway_test.go` |
| `UT-ORD-062` | `PaymentGateway` 返金 | モック HTTP 応答 | HTTP 200 / HTTP 500 / タイムアウト | `Ok` / `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/infrastructure/gateways/payment/payment_gateway_test.go` |
| `UT-ORD-065` | `LoggingEventPublisher` | 同値分割 | 引き出したイベントと空スライス | 設定された writer へイベントを書き込み `Ok` | `SCN-ORD-002-01` | `internal/infrastructure/gateways/events/logging_event_publisher_test.go` |
| `UT-ORD-066` | `DriverOrderRepository` | 状態遷移 | 古い version での保存 | `Err(CONFLICT)` | `SCN-ORD-002-03` | `internal/infrastructure/repositories/order/repository_test.go` |
| `UT-ORD-067` | `DriverOrderRepository` | 同値分割 | `version` なしの旧レコード | version 0 として扱い、保存で 1 に増加 | `SCN-ORD-001-01` | `internal/infrastructure/repositories/order/repository_test.go` |
| `UT-ORD-068` | `DriverOrderRepository` | 障害注入 | 新規キー参照後の `Put` 失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `internal/infrastructure/repositories/order/repository_test.go` |
