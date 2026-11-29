<!-- ai-ddd-translation: source=order.md sha256=5030be6d9e48e4140e79991f39ed4796f862460ae12a10ed84a61d7a39b74291 locale=ja -->

# 単体テスト仕様 — domain/entities/order, domain/value_objects/shared, domain/value_objects/order

| ID | 設計要素 | 技法 | 入力 | 期待結果 | 根拠 | 自動テスト |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-001` | `OrderId` | 同値分割 | 空白 / 非文字列 / トリム済み文字列 | `Err(INVALID_ORDER_ID)` または `ValueError`、`Ok` はトリム済み | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-002` | `CustomerId` | 同値分割 | 空白 / 非文字列 / トリム済み文字列 | `Err(INVALID_CUSTOMER_ID)` または `ValueError`、`Ok` はトリム済み | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-003` | `ProductId` | 同値分割 | 空 / 非文字列 / トリム済み文字列 | `Err(INVALID_PRODUCT_ID)` または `ValueError`、`Ok` はトリム済み | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-004` | `Quantity` | 境界値分析 | `0`, `1`, `100`, `101`, `1.5`, `True`, `"1"` | `1..100` の整数で `Ok`、それ以外は `Err`/`ValueError` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-005` | `Money` | 境界値分析 | `-1`, `10.5`, `True`, `"10"`, `0 JPY`, `MAX_SAFE_INTEGER JPY`, `5 USD`, `5 EUR` | 不正な金額・通貨で `Err`/`ValueError`、それ以外は `Ok` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-006` | `Money` 演算 | 同値分割 | `multiply_money`, `add_money` の同一・異種通貨 | 正しい積・和、または `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-007` | `Order.create`（0 明細） | 境界値分析 | 空の明細タプル | `Err(EMPTY_ORDER_LINES)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-008` | `Order.create`（6 明細） | 境界値分析 | 重複しない 6 明細 | `Err(TOO_MANY_ORDER_LINES)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-009` | `Order.create`（重複） | エラー推測 | 同一 `ProductId` の 2 明細 | `Err(DUPLICATE_PRODUCT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-010` | `Order.create`（通貨） | エラー推測 | `JPY` と `USD` の混在 | `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-011` | `Order.create`（正常） | 同値分割 | 有効な 1..5 明細 | `Ok(Draft)` と正確な `total_amount()` | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-012` | `Order.confirm` | 状態遷移 | `Draft -> Confirmed`、2 回目の `confirm()` | `Confirmed` + `OrderConfirmedEvent`、2 回目は `INVALID_ORDER_STATE` | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-013` | `Order.cancel` | 状態遷移 | `Confirmed -> Cancelled`、2 回目の `cancel()` | `Cancelled` + `OrderCancelledEvent`、2 回目は `INVALID_ORDER_STATE` | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-032` | 値オブジェクト構築 | エラー推測 | ID・`Quantity`・`Money` の不正な直接構築 | 不正値が流通する前にコンストラクタが `ValueError` を投げる | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-033` | Factory 分離 | 同値分割 | `Order.create` と `Order.reconstitute`、不正な version/status/明細、直接構築 | 新規生成は常に `Draft`/version 0/イベント空、再構築は不変条件を検証、直接構築は `TypeError` | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-034` | Entity 同一性 | 同値分割 | 同一 `OrderId` で状態違い / 異なる `OrderId` / 非 Order | `OrderId` のみで等価判定・ハッシュ | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-035` | イベントライフサイクル | 状態遷移 | `pull_events()` の 2 回呼び出しと `clear_events()` | イベントは 1 回だけ引き出され、クリアされる | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-036` | 遷移可否判定 | 状態遷移 | 各状態での `can_confirm()` / `can_cancel()` | 正しい真偽値 | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-037` | 偽造 `OrderLine` | エラー推測 | 明細風オブジェクト内の不正な `ProductId` | `Err(INVALID_PRODUCT_ID)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-038` | Money オーバーフロー | 境界値分析 | `MAX_SAFE_INTEGER` の加算・乗算 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-039` | 偽造 Quantity/Money | エラー推測 | 明細風オブジェクト内の不正な `Quantity` / `Money` | `Err(INVALID_QUANTITY)` / `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-052` | `total_amount` 加算オーバーフロー | 境界値分析 | 和がオーバーフローする 2 明細 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-053` | 値オブジェクト等価性 | 同値分割 | 等しい・等しくない値オブジェクト | 属性値による等価判定 | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-054` | `create_money` ファクトリ | 同値分割 | 有効・負・安全範囲外の金額 | `Ok` / `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-063` | 合計オーバーフローでの確定 | 境界値分析 | 合計がオーバーフローする注文の確定 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-069` | `total_amount` 乗算オーバーフロー | 境界値分析 | 単価 `MAX_SAFE_INTEGER`・数量 2 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
