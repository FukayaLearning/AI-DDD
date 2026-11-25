<!-- ai-ddd-translation: source=order.md sha256=87e5859e872b2eb75e3388f16232f65ae6241288224c120de05c047277c513a7 locale=ja -->

# 単体試験仕様書 — domain/entities/order, domain/value_objects/shared, domain/value_objects/order

| ID | 設計要素 | 試験技法 | 入力 | 期待結果 | 根拠 | 自動試験 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-001` | `OrderId` | 同値分割 | 空白文字列 / 前後空白付き文字列 | `Err(INVALID_ORDER_ID)` / `Ok` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-002` | `CustomerId` | 同値分割 | 空文字列 / 前後空白付き文字列 | `Err(INVALID_CUSTOMER_ID)` / `Ok` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-003` | `ProductId` | 同値分割 | 空文字列 / 前後空白付き文字列 | `Err(INVALID_PRODUCT_ID)` / `Ok` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-004` | `Quantity` | 境界値分析 | `0`, `1`, `100`, `101` | `1..100` は `Ok`、それ以外は `Err(INVALID_QUANTITY)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-005` | `Money` | 境界値分析 | `-1`, `0 JPY`, `500 JPY`, `5 USD`, `5 EUR` | 負値・未対応通貨は `Err`、それ以外は `Ok` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-006` | `Money` 演算 | 同値分割 | `MultiplyMoney`、`AddMoney` の同一通貨・異通貨 | 正しい積・和、または `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-007` | `NewOrder`（明細 0 件） | 境界値分析 | 空の明細スライス | `Err(EMPTY_ORDER_LINES)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-008` | `NewOrder`（明細 6 件） | 境界値分析 | 重複のない明細 6 件 | `Err(TOO_MANY_ORDER_LINES)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-009` | `NewOrder`（重複） | エラー推測 | 同一 `ProductId` を持つ明細 2 件 | `Err(DUPLICATE_PRODUCT)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-010` | `NewOrder`（通貨） | エラー推測 | `JPY` と `USD` が混在する明細 | `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-011` | `NewOrder`（正常） | 同値分割 | 有効な明細 1〜5 件 | `Ok(Draft)` かつ `TotalAmount()` が正確 | `SCN-ORD-001-01` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-012` | `Confirm` | 状態遷移 | `Draft` -> `Confirmed` -> `Confirm()` | `Confirmed` と `OrderConfirmedEvent`、2 回目の confirm は `INVALID_ORDER_STATE` | `SCN-ORD-002-01` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-013` | `Cancel` | 状態遷移 | `Confirmed` -> `Cancelled` -> `Cancel()` | `Cancelled` と `OrderCancelledEvent`、2 回目の cancel は `INVALID_ORDER_STATE` | `SCN-ORD-003-01` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-032` | 集約・値オブジェクトのカプセル化 | リフレクション | 公開フィールドとゼロ値の値オブジェクト | 全フィールドが非公開であり、ゼロ値はファクトリ/集約で拒否される | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-033` | Factory の分離 | 同値分割 | `NewOrder` と `RehydrateOrder`、不正な version/status | 新規生成は常に `Draft`・version 0、再構築は不変条件を検証 | `SCN-ORD-001-01` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-034` | Entity の同一性 | 同値分割 | 同一 `OrderId` で状態が異なる / 異なる `OrderId` | `OrderId` のみで等価判定 | `SCN-ORD-001-01` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-035` | イベントライフサイクル | 状態遷移 | `PullEvents()` を 2 回、`ClearEvents()` | イベントは 1 回だけ引き出され、クリアされる | `SCN-ORD-002-01` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-036` | 遷移述語 | 状態遷移 | 各状態での `CanConfirm()` / `CanCancel()` | 正しい述語値 | `SCN-ORD-002-01` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-037` | 偽造 `OrderLine` | エラー推測 | ゼロ値の `OrderLine` | `Err(INVALID_PRODUCT_ID)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-038` | Money のオーバーフロー | 境界値分析 | `math.MaxInt64` の加算・乗算 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-039` | 偽造 Quantity/Money | エラー推測 | 明細内のゼロ値 `Quantity` と `Money` | `Err(INVALID_QUANTITY)` / `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-052` | `TotalAmount` のオーバーフロー | 境界値分析 | 合計がオーバーフローする 2 明細 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-053` | 値オブジェクトの等価性 | 同値分割 | 等しい・等しくない値オブジェクト | 属性による等価判定 | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-054` | `NewMoney` ファクトリ | 同値分割 | 有効な金額と負の金額 | `Ok` / `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `internal/domain/entities/order/order_test.go` |
| `UT-ORD-063` | 合計オーバーフロー時の確定 | 境界値分析 | 合計がオーバーフローする注文の確定 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-01` | `internal/domain/entities/order/order_test.go` |
