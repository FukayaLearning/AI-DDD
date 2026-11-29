<!-- ai-ddd-translation: source=order.md sha256=cb1cc671abc0938179f4eedd46fa1e0f9ea4e84a6010303cf9602f001e9ee407 locale=ja -->

# 単体試験仕様書 — application/services/order, application/dtos/order, application/ports/{inventory,payment,events}

| ID | 設計要素 | 試験技法 | 入力 | 期待結果 | 根拠 | 自動試験 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-021` | `PlaceOrder` | シナリオ 1 対 1 | 有効な `PlaceOrderCommand` | 合計が算出された `Ok(Draft)`、イベントなし | `SCN-ORD-001-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-022` | `PlaceOrder` | シナリオ 1 対 1 | 不正な `orderId`・`customerId`・`productId`・`quantity`・`unitAmount`、または明細 0 件 | 保存を行わず対応する `DomainError` | `SCN-ORD-001-02` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-023` | `PlaceOrder` | シナリオ 1 対 1 | リポジトリが失敗する有効なコマンド | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-024` | `GetOrder` | 同値分割 | 空 ID・存在しない ID・既存注文・オーバーフロー合計 | `INVALID_ORDER_ID`・`ORDER_NOT_FOUND`・`Ok(dto)`・`INVALID_MONEY_AMOUNT` | `SCN-ORD-004-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-025` | `ConfirmOrder` | シナリオ 1 対 1 | 有効な Draft 注文 | `Ok(Confirmed)` と 1 件のイベント発行 | `SCN-ORD-002-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-026` | `ConfirmOrder` | シナリオ 1 対 1 | 不正 ID、未存在注文、確定済み注文 | `INVALID_ORDER_ID`、`ORDER_NOT_FOUND`、`INVALID_ORDER_STATE` | `SCN-ORD-002-02` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-040` | `ConfirmOrder` の補償 | シナリオ 1 対 1 | 在庫引当後の決済拒否 | `Err(PAYMENT_DECLINED)` かつ在庫解放、注文は `Draft` のまま | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-041` | `ConfirmOrder` の補償 | シナリオ 1 対 1 | 決済成功後の保存失敗 | `Err(REPOSITORY_ERROR)` かつ返金 | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-042` | `ConfirmOrder` のイベント発行 | シナリオ 1 対 1 | 発行失敗 | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-002-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-043` | `CancelOrder` | シナリオ 1 対 1 | Draft と Confirmed の注文 | `Ok(Cancelled)`。Confirmed の取消は在庫解放と返金を行う | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-044` | `CancelOrder` | シナリオ 1 対 1 | 不正 ID、未存在注文、取消済み注文 | `INVALID_ORDER_ID`、`ORDER_NOT_FOUND`、`INVALID_ORDER_STATE` | `SCN-ORD-003-02` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-045` | `CancelOrder` の補償 | シナリオ 1 対 1 | 在庫解放または返金の失敗 | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-046` | `ConfirmOrder` の補償 | シナリオ 1 対 1 | 決済失敗後の在庫解放失敗 | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-047` | `PlaceOrder` のイベント発行 | シナリオ 1 対 1 | 発行失敗 | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-001-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-048` | `ConfirmOrder` の補償 | シナリオ 1 対 1 | 保存失敗後の返金失敗 | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-049` | `CancelOrder` の永続化 | シナリオ 1 対 1 | 保存失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-050` | `CancelOrder` のイベント発行 | シナリオ 1 対 1 | 発行失敗 | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-055` | `ConfirmOrder` の在庫失敗 | シナリオ 1 対 1 | 在庫引当失敗 | `Err(INSUFFICIENT_STOCK)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-056` | `CancelOrder` のオーバーフロー | シナリオ 1 対 1 | 合計がオーバーフローする Confirmed 注文 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-057` | `GetOrder` の読み取り失敗 | シナリオ 1 対 1 | リポジトリ読み取り失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-004-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-058` | `ConfirmOrder` の読み取り失敗 | シナリオ 1 対 1 | リポジトリ読み取り失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-059` | `CancelOrder` の読み取り失敗 | シナリオ 1 対 1 | リポジトリ読み取り失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-060` | DTO 契約 | コンパイル時アサーション | `OrderUseCases` 実装と DTO フィールド | DTO が `Version`、`CanConfirm`、`CanCancel` を持つ | `SCN-ORD-004-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-064` | `ConfirmOrder` のオーバーフロー | シナリオ 1 対 1 | 合計がオーバーフローする注文 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
