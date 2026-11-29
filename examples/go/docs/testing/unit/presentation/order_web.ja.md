<!-- ai-ddd-translation: source=order_web.md sha256=53cdfbb02467edc81494ac820cec67c327f28fd8b147cfddbe20c43d8fe0caad locale=ja -->

# 単体試験仕様書 — presentation/controllers/order, presentation/views/order, presentation/i18n

| ID | 設計要素 | 試験技法 | 入力 | 期待結果 | 根拠 | 自動試験 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-027` | 注文作成フォーム | ヘッドレスブラウザー分岐 | 不正なフォーム送信と有効なフォーム送信 | 422 ではエラーバナー、200 では合計付きの `Draft` 注文表示 | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-028` | 承認操作 | ヘッドレスブラウザー分岐 | `ConfirmOrder` のモックが `INSUFFICIENT_STOCK` を返した後に `Ok(Confirmed)` | エラーバナー、その後 `Confirmed` 状態と承認ボタンの無効化 | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-029` | 取消操作 | ヘッドレスブラウザー分岐 | `CancelOrder` のモックが `REPOSITORY_ERROR` を返した後に `Ok(Cancelled)` | エラーバナー、その後 `Cancelled` 状態と両操作ボタンの無効化 | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-030` | 詳細・ルート・入力防御の分岐 | ヘッドレスブラウザー・HTTP 分岐 | 既存注文 GET、未存在注文 GET、未定義ルート、欠落・非数値・不正なフォーム値 | 注文詳細 DOM、エラーバナー、404 表示、解析済み不正値を持つ 422 | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-031` | ロケール別 UI カタログ | ヘッドレスブラウザー分岐 | `ja` と `en` のメッセージカタログで起動したサーバー | ロケール別の見出し・ボタンと一致する `<html lang>` | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-051` | 複数明細フォーム | ヘッドレスブラウザー分岐 | Add line ボタン、2 明細の入力、最大 5 明細 | 両明細が詳細表示され、行数は 5 で上限 | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
