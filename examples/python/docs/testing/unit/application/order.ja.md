<!-- ai-ddd-translation: source=order.md sha256=3a6c516d9945eb93d23f8c0dd1218075ade72812f51aa177a064e264c8860f31 locale=ja -->

# 単体テスト仕様 — application/services/order, application/dtos/order, application/ports/{inventory,payment,events}

| ID | 設計要素 | 技法 | 入力 | 期待結果 | 根拠 | 自動テスト |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-021` | `place_order` | Scenario 1-to-1 | 有効な `PlaceOrderCommand` | `Ok(Draft)`、合計計算済み、イベントなし | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-022` | `place_order` | Scenario 1-to-1 | 不正な `order_id`/`customer_id`/`product_id`/`quantity`/`unit_amount`/`currency`、空明細 | 対応する `DomainError`、保存なし | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-023` | `place_order` | Scenario 1-to-1 | リポジトリ障害 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-024` | `get_order` | 同値分割 | 空 ID、存在しない ID、既存注文、合計オーバーフロー | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `Ok(dto)`, `INVALID_MONEY_AMOUNT` | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-025` | `confirm_order` | Scenario 1-to-1 | 有効な `Draft` 注文 | `Ok(Confirmed)` と 1 件のイベント発行 | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-026` | `confirm_order` | Scenario 1-to-1 | 空 ID、存在しない注文、確定済み注文、キャンセル済み注文 | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `INVALID_ORDER_STATE` | `SCN-ORD-002-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-040` | `confirm_order` 補償 | Scenario 1-to-1 | 在庫引当後の決済拒否 | `Err(PAYMENT_DECLINED)`、在庫解放、注文は `Draft` のまま | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-041` | `confirm_order` 補償 | Scenario 1-to-1 | 決済成功後の保存失敗 | `Err(REPOSITORY_ERROR)`、決済返金 | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-042` | `confirm_order` イベント発行 | Scenario 1-to-1 | 非空イベントでパブリッシャ障害 | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-043` | `cancel_order` | Scenario 1-to-1 | `Draft` と `Confirmed` 注文 | `Ok(Cancelled)`、確定済みは在庫解放と返金 | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-044` | `cancel_order` | Scenario 1-to-1 | 空 ID、存在しない注文、既にキャンセル済み | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `INVALID_ORDER_STATE` | `SCN-ORD-003-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-045` | `cancel_order` 補償 | Scenario 1-to-1 | 在庫解放または返金の失敗 | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-046` | `confirm_order` 補償 | Scenario 1-to-1 | 決済失敗後の在庫解放失敗 | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-047` | `place_order` イベント発行 | Scenario 1-to-1 | パブリッシャ障害 | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-048` | `confirm_order` 補償 | Scenario 1-to-1 | 保存失敗後の返金失敗 | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-049` | `cancel_order` 永続化 | Scenario 1-to-1 | 保存失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-050` | `cancel_order` イベント発行 | Scenario 1-to-1 | 非空イベントでパブリッシャ障害 | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-055` | `confirm_order` 在庫不足 | Scenario 1-to-1 | 在庫引当失敗 | `Err(INSUFFICIENT_STOCK)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-056` | `cancel_order` オーバーフロー | Scenario 1-to-1 | 合計がオーバーフローする確定済み注文 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-057` | `get_order` 読み取り障害 | Scenario 1-to-1 | リポジトリ読み取り失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-058` | `confirm_order` 読み取り障害 | Scenario 1-to-1 | リポジトリ読み取り失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-059` | `cancel_order` 読み取り障害 | Scenario 1-to-1 | リポジトリ読み取り失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-064` | `confirm_order` オーバーフロー | Scenario 1-to-1 | 合計がオーバーフローする注文 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
