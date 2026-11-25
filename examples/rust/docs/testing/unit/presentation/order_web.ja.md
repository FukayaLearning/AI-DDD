<!-- ai-ddd-translation: source=order_web.md sha256=96ad339942c3d84baa50f9d4ce380d0a8a6477945f5df6d322434e8047d0db8d locale=ja -->

# 単体試験仕様書 — presentation/controllers/order, presentation/views/order, presentation/i18n

| ID | 設計要素 | 試験技法 | 入力 | 期待結果 | 根拠 | 自動試験 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-027` | 注文作成フォーム | ヘッドレスブラウザー分岐 | 不正送信と有効送信 | 422 でエラーバナー、200 で合計付き `Draft` 画面 | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-028` | 確定操作 | ヘッドレスブラウザー分岐 | `INSUFFICIENT_STOCK` 後に `Ok(Confirmed)` | エラーバナー、その後 `Confirmed` と確定ボタン無効化 | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-029` | 取消操作 | ヘッドレスブラウザー分岐 | `REPOSITORY_ERROR` 後に `Ok(Cancelled)` | エラーバナー、その後 `Cancelled` と両ボタン無効化 | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-030` | 詳細・404 ルート | ヘッドレスブラウザー・HTTP 分岐 | 既存注文 GET、未存在注文 GET、未定義ルート GET、未定義 POST/PUT | 注文詳細 DOM、`ORDER_NOT_FOUND` バナー、404 画面 | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-031` | ロケール別 UI カタログ | ヘッドレスブラウザー分岐 | `ja` と `en` のメッセージカタログ | ロケール別の見出し・ボタンと一致する `<html lang>` | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-051` | 複数明細フォーム | ヘッドレスブラウザー分岐 | 明細追加ボタンと 2 明細の入力 | 詳細画面に両明細が表示される | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-069` | 入力防御 | 境界値・HTTP 分岐 | 欠落・非数値の明細フィールド、欠落・未対応通貨 | HTTP 500 ではなく 422 のドメイン検証エラー | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
