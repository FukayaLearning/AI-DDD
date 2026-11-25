<!-- ai-ddd-translation: source=order.md sha256=f5a8408a3d5df2aa81ad54f7f8ac1e4f1750c2a290f9bad6ab8129bdcdc3beb7 locale=ja -->

# 単体試験仕様書 — domain/entities/order, domain/value_objects/shared, domain/value_objects/order

| ID | 設計要素 | 試験技法 | 入力 | 期待結果 | 根拠 | 自動試験 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-001` | `OrderId` | 同値分割 | 空白文字列 / トリム済み文字列 | `Err(INVALID_ORDER_ID)` / `Ok` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-002` | `CustomerId` | 同値分割 | 空文字列 / トリム済み文字列 | `Err(INVALID_CUSTOMER_ID)` / `Ok` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-003` | `ProductId` | 同値分割 | 空文字列 / トリム済み文字列 | `Err(INVALID_PRODUCT_ID)` / `Ok` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-004` | `Quantity` | 境界値分析 | `0`, `1`, `100`, `101` | `1..100` で `Ok`、それ以外は `Err(INVALID_QUANTITY)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-005` | `Money` | 境界値分析 | `-1`, `0 JPY`, `500 JPY`, `5 USD`, `5 EUR` | 負数・未対応通貨で `Err`、それ以外は `Ok` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-006` | `Money` 演算 | 同値分割 | `multiply_money`, `add_money` の同一・異種通貨 | 正しい積・和、または `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-007` | `Order::create`（0 明細） | 境界値分析 | 空の明細配列 | `Err(EMPTY_ORDER_LINES)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-008` | `Order::create`（6 明細） | 境界値分析 | 重複しない 6 明細 | `Err(TOO_MANY_ORDER_LINES)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-009` | `Order::create`（重複） | エラー推測 | 同一 `ProductId` の 2 明細 | `Err(DUPLICATE_PRODUCT)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-010` | `Order::create`（通貨） | エラー推測 | `JPY` と `USD` の混在 | `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-011` | `Order::create`（正常） | 同値分割 | 有効な 1..5 明細 | `Ok(Draft)` と正確な `total_amount()` | `SCN-ORD-001-01` | `tests/ordering_test.rs` |
| `UT-ORD-012` | `Order::confirm` | 状態遷移 | `Draft` -> `Confirmed` -> `confirm()` | `Confirmed` + `OrderConfirmedEvent`、2 回目は `INVALID_ORDER_STATE` | `SCN-ORD-002-01` | `tests/ordering_test.rs` |
| `UT-ORD-013` | `Order::cancel` | 状態遷移 | `Confirmed` -> `Cancelled` -> `cancel()` | `Cancelled` + `OrderCancelledEvent`、2 回目は `INVALID_ORDER_STATE` | `SCN-ORD-003-01` | `tests/ordering_test.rs` |
| `UT-ORD-032` | 値オブジェクト構築 | エラー推測 | ID・`Quantity`・`Money`・`Currency` の不正なファクトリ入力 | 不正値が流通する前にファクトリが拒否 | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-033` | Factory 分離 | 同値分割 | `Order::create` と `Order::reconstitute`、不正な version | 新規生成は常に `Draft`/version 0、再構築は不変条件を検証 | `SCN-ORD-001-01` | `tests/ordering_test.rs` |
| `UT-ORD-034` | Entity 同一性 | 同値分割 | 同一 `OrderId` で状態違い / 異なる `OrderId` | `OrderId` のみで等価判定 | `SCN-ORD-001-01` | `tests/ordering_test.rs` |
| `UT-ORD-035` | イベントライフサイクル | 状態遷移 | `pull_events()` の 2 回呼び出しと `clear_events()` | イベントは 1 回だけ引き出され、クリアされる | `SCN-ORD-002-01` | `tests/ordering_test.rs` |
| `UT-ORD-036` | 遷移可否判定 | 状態遷移 | 各状態での `can_confirm()` / `can_cancel()` | 正しい真偽値 | `SCN-ORD-002-01` | `tests/ordering_test.rs` |
| `UT-ORD-037` | `OrderLine` カプセル化 | カプセル化 | `ProductId`・`Quantity`・`Money` の読み取り専用アクセサ | 外部から変更できない値が返る | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-038` | Money オーバーフロー | 境界値分析 | `i64::MAX` の加算・乗算 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-039` | `OrderLine` アクセサ | カプセル化 | 数量と単価のアクセサ | 検証済みの `Quantity` と `Money` が返る | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-052` | `total_amount` オーバーフロー | 境界値分析 | 和がオーバーフローする 2 明細 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-053` | 値オブジェクト等価性 | 同値分割 | 等しい・等しくない値オブジェクト | 属性値による等価判定 | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-054` | `create_money` ファクトリ | 同値分割 | 有効・負の金額 | `Ok` / `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-063` | 合計オーバーフローでの確定 | 境界値分析 | 合計がオーバーフローする注文の確定 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-01` | `tests/ordering_test.rs` |
