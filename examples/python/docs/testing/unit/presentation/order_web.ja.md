<!-- ai-ddd-translation: source=order_web.md sha256=f08fcd17e96d8c8f2aa2d7ff0477ad4b7f2fdd654c5443481dc199769cd25390 locale=ja -->

# 単体テスト仕様 — presentation/controllers/order, presentation/views/order, presentation/i18n

| ID | 設計要素 | 技法 | 入力 | 期待結果 | 根拠 | 自動テスト |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-027` | 注文作成フォーム | 分岐カバレッジ | 不正送信と有効送信 | 422 でエラーメッセージ、200 で合計付き `Draft` 画面 | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-028` | 確定操作 | 分岐カバレッジ | `INSUFFICIENT_STOCK` 後に `Ok(Confirmed)` | エラーメッセージ、その後 `Confirmed` と確定ボタン無効化 | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-029` | キャンセル操作 | 分岐カバレッジ | `REPOSITORY_ERROR` 後に `Ok(Cancelled)` | エラーメッセージ、その後 `Cancelled` と両ボタン無効化 | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-030` | 詳細・404 ルート | 分岐カバレッジ | 既存注文 GET、未知注文 GET、未知ルート GET、未知 POST/PUT | 注文詳細 DOM、エラーメッセージ、404 画面 | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-031` | ローカライズ UI | ヘッドレスブラウザ分岐 | `ja` と `en` のメッセージカタログ | ローカライズされた見出し・ボタンと `<html lang>` の一致 | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-051` | 複数明細フォームと入力防御 | ヘッドレスブラウザ・解析分岐 | 明細追加ボタン、2 明細の入力、欠落/非数値/繰り返しフィールド | 両明細を表示し、欠落・不正入力はドメイン検証入力となり HTTP 500 にならない | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
