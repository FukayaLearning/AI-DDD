<!-- ai-ddd-translation: source=../../tasks.md sha256=a1d64c6692935b680f0ebd8ea16ecb492a319c938331504e2118895397091e56 locale=ja -->

# タスク

## 1. 戦略的文書とドメイン層の TDD（100% C1）

- [x] 1.1 Core Domain / 汎用サブドメイン / 共有カーネルの決定を含め、`docs/domain/ubiquitous-language.md` と `docs/domain/context-map.md` を同期する
- [x] 1.2 カプセル化された値オブジェクト、`NewOrder`/`RehydrateOrder`、同一性比較、イベントの pull/clear ライフサイクル、`Result` の合計、エラー型分離、`version` を実装し、100% C1 カバレッジまで単体試験を書く

## 2. インフラ層の 3 分割 TDD（`drivers/` を除き 100% C1）

- [x] 2.1 純粋な `OrderMapper`（イベント永続化なし）を実装し、100% C1 カバレッジまで単体試験を書く
- [x] 2.2 `internal/infrastructure/drivers/` 配下に分岐のない `kv_driver.go` と `http_driver.go` を実装する
- [x] 2.3 `DriverOrderRepository`（version 競合）、`InventoryGateway` / `PaymentGateway`（引当/解放、決済/返金）、`LoggingEventPublisher` を実装し、モックドライバの異常系を含む単体試験を 100% C1 カバレッジまで書く

## 3. アプリケーション層のシナリオ TDD（100% C1）

- [x] 3.1 `OrderApplicationService`、保存後の `DomainEventPublisher` 発行、補償、遷移後の集約使用、OpenSpec シナリオとの 1 対 1 試験を実装し、100% C1 カバレッジまで書く

## 4. プレゼンテーション層の Mock x Chromium Web UI TDD（100% C1）

- [x] 4.1 `CanConfirm`/`CanCancel`、安全な入力解析、1〜5 明細フォームを備えた Web UI サーバーを実装し、全 UI 分岐にわたる Mock + ヘッドレス Chromium ブラウザ試験を 100% C1 カバレッジまで実行する

## 5. ガバナンスと結合検証

- [x] 5.1 `ai-ddd verify`、`ai-ddd trace --check`、C1 100% カバレッジスイート、バイナリプロセスの結合試験を実行する
