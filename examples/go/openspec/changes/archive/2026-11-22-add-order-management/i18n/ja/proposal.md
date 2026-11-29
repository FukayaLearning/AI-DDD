<!-- ai-ddd-translation: source=../../proposal.md sha256=5277668c5ee0ebda4cfab8d38ca923021fecc06201b3a4524b1fe7de7bb940b9 locale=ja -->

# 提案

## なぜ

Ordering 境界づけられたコンテキストには、注文ライフサイクル全体（作成、外部在庫引当と決済捕捉を伴う確定、取消、Web UI での照会）の機能が必要であり、DDD に厳密に沿ってモデル化し、Go で 100% C1 カバレッジを検証する。

## 境界づけられたコンテキストとユビキタス言語

- **境界づけられたコンテキスト**: `ordering`（プラットフォーム規約: 1 リポジトリ = 1 境界づけられたコンテキスト）
- **コアドメイン**: `ordering`。`inventory` と `payment` は別リポジトリの汎用/支援サブドメインであり（リポジトリ間 OpenSpec 連携は `T.B.D.`）、腐敗防止層ポート経由でアクセスする。
- **共有カーネル**: 現時点ではなし。
- **新規 / 更新用語**（`docs/domain/ubiquitous-language.md` と同期）:
  - `Order`: `OrderLine` 明細、ライフサイクル（`Draft` -> `Confirmed` -> `Cancelled`）、楽観的並行性の `version` を管理する集約ルート。
  - `OrderId`、`CustomerId`、`ProductId`: 検証済みの非空識別子値オブジェクト。
  - `Money`: `Currency`（`JPY` | `USD`）と組になる非負の整数最小単位金額。
  - `Quantity`: 1〜100 に制約された正の整数の数量。
  - `OrderLine`: `ProductId`、`Quantity`、単価 `Money` を保持する集約内値オブジェクト。自身の同一性は持たない。
  - `OrderConfirmedEvent`、`OrderCancelledEvent`: 集約遷移時に記録され、保存成功後に発行されるドメインイベント。

## 変更内容

- 注文作成、確定（補償を伴う在庫・決済オーケストレーション）、取消（確定済み注文の在庫解放と返金を含む）、詳細照会の機能を導入する。
- `DomainError` / `InfrastructureError` を分離した 4 層 DDD 実装（`domain`、`application`、`infrastructure`、`presentation`）を追加する。
- 注文の作成（1〜5 明細）、照会、確定、取消を行う Web UI を提供する。

## ケイパビリティ

### 新規ケイパビリティ
- `ordering/order-management`: 注文作成、在庫引当と決済捕捉を伴う確定、取消、Web UI ライフサイクル管理。

### 変更ケイパビリティ
<!-- なし -->

## 影響

- **ドメインモデル**: `Order`、`OrderLine`、`OrderId`、`CustomerId`、`ProductId`、`Money`、`Quantity`、`OrderRepository`、`DomainError`、`InfrastructureError`。
- **アプリケーションユースケース**: `OrderApplicationService`（`PlaceOrder`、`ConfirmOrder`、`CancelOrder`、`GetOrder`）と `DomainEventPublisher`。
- **インフラストラクチャ**: `OrderMapper`、`DriverOrderRepository`、`InventoryGateway`、`PaymentGateway`、`LoggingEventPublisher`、分岐のない `drivers/`。
- **プレゼンテーション**: Web UI ルート（`GET /`、`GET /orders/:id`、`POST /orders`、`POST /orders/:id/confirm`、`POST /orders/:id/cancel`）。
- **配布 / 結合**: 実ファイル KV と HTTP ドライバを組み込んだ Go バイナリ `cmd/server`。
