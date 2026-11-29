<!-- ai-ddd-translation: source=ordering.md sha256=84c4f2375702e5483e898c9de44f5d388741296c21a200ce211f5a0be55aa76e locale=ja -->

# 単体テスト仕様 — infrastructure/mappers/order, infrastructure/repositories/order, infrastructure/gateways/{inventory,payment,events}

| ID | 設計要素 | 技法 | 入力 | 期待結果 | 根拠 | 自動テスト |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-014` | `order_mapper` | 同値分割 | 有効なレコード、version なしの旧レコード、不正なフィールド/version/status | `Ok(Order)` または `Err(REPOSITORY_ERROR)`、イベントは永続化しない | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-015` | `DriverOrderRepository` | モックドライバ正常・未存在 | インメモリ KV ドライバ（`save`, `find_by_id`, 欠落キー `FileNotFoundError`） | `Ok` / `Err(ORDER_NOT_FOUND)`、version を増分 | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-016` | `DriverOrderRepository` | モックドライバ障害 | I/O 例外または破損 JSON | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-017` | `InventoryGateway` 引当 | モック HTTP 応答 | HTTP 200 / HTTP 409 | `Ok` / `Err(INSUFFICIENT_STOCK)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-018` | `InventoryGateway` 引当 | モック HTTP 障害 | HTTP 500 / ネットワークタイムアウト | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-019` | `PaymentGateway` 決済 | モック HTTP 応答 | HTTP 200 / HTTP 402 | `Ok` / `Err(PAYMENT_DECLINED)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-020` | `PaymentGateway` 決済 | モック HTTP 障害 | HTTP 503 / ネットワークタイムアウト | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-061` | `InventoryGateway` 解放 | モック HTTP 応答 | HTTP 200 / HTTP 500 / タイムアウト / 明示的な解放 URL | `Ok` / `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-062` | `PaymentGateway` 返金 | モック HTTP 応答 | HTTP 200 / HTTP 500 / タイムアウト / 明示的な返金 URL | `Ok` / `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-065` | `LoggingEventPublisher` | 同値分割 | 引き出した確定/取消イベントと空タプル | イベントをログ出力し `Ok` | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-066` | `DriverOrderRepository` | 状態遷移 | 古い version での保存 | `Err(CONFLICT)` | `SCN-ORD-002-03` | `tests/unit/test_ordering.py` |
| `UT-ORD-067` | `DriverOrderRepository` | 同値分割 | `version` を持たない旧レコード | version 0 として扱い、保存で 1 に増分 | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-068` | `DriverOrderRepository` | 障害注入 | 新規キー参照後の `put` 失敗 | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `tests/unit/test_ordering.py` |
