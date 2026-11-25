<!-- ai-ddd-translation: source=../../proposal.md sha256=f45d6a996bce32f420818cace271d9a24a5c6245428b8fd92e504ddab39923d7 locale=ja -->

# 提案

## なぜ

Ordering 境界づけられたコンテキストには、注文作成、在庫引当と決済捕捉を伴う確定、キャンセル、Web UI での照会という完全な注文ライフサイクル能力が必要である。これを DDD に厳密に従ってモデル化し、外部ランタイムクレートに依存せず Rust で検証する。

## 境界づけられたコンテキストと言語

- **境界づけられたコンテキスト**: `ordering`（プラットフォーム規約: 1 リポジトリ = 1 境界づけられたコンテキスト）
- **コアドメイン**: `ordering`。`inventory` と `payment` は別リポジトリの汎用/支援サブドメイン（リポジトリ間 OpenSpec 連携は `T.B.D.`）で、腐敗防止層ポート経由でアクセスする。
- **共有カーネル**: 現時点ではなし。
- **新規/更新用語**（`docs/domain/ubiquitous-language.md` と同期）:
  - `Order`: `OrderLine` とライフサイクル（`Draft` -> `Confirmed` -> `Cancelled`）、楽観的並行性の `version` を管理する集約ルート。
  - `OrderId`, `CustomerId`, `ProductId`: 空でないことを検証する識別子 Value Object。
  - `Money`: 非負の整数最小単位金額と `Currency`（`JPY` | `USD`）。
  - `Quantity`: 1〜100 に制約された正の整数。
  - `OrderLine`: `ProductId`、`Quantity`、単価 `Money` を持つ集約内 Value Object。自身の同一性は持たない。
  - `OrderConfirmedEvent`, `OrderCancelledEvent`: 集約遷移時に記録され、保存成功後に発行されるドメインイベント。

## 何が変わるか

- 注文作成、確定（在庫・決済オーケストレーションと補償）、キャンセル（確定済みは在庫解放と返金）、詳細照会の能力を Rust（`std` のみのオフライン対応クレート）で導入する。
- 分離された `DomainError` / `InfrastructureError` と `DomainResult<T, OrderError>` を用いる 4 層 DDD 実装を追加する。
- 注文作成（1〜5 明細）、照会、確定、キャンセルの Web UI を提供し、Mock UseCases + Headless Chromium で検証する。

## ケイパビリティ

### 新規ケイパビリティ
- `ordering/order-management`: 注文作成、在庫引当と決済捕捉を伴う確定、キャンセル、Web UI ライフサイクル管理。

### 変更ケイパビリティ
<!-- なし -->

## 影響

- **ドメインモデル**: `Order`, `OrderLine`, `OrderId`, `CustomerId`, `ProductId`, `Money`, `Quantity`, `OrderRepository`, `DomainError`, `InfrastructureError`。
- **アプリケーションユースケース**: `OrderApplicationService`, `DomainEventPublisher`。
- **インフラストラクチャ**: `order_mapper`, `DriverOrderRepository`, `InventoryGateway`, `PaymentGateway`, `LoggingEventPublisher`, 分岐なし `src/infrastructure/drivers/`。
- **プレゼンテーション**: Web UI ルート（`GET /`, `GET /orders/:id`, `POST /orders`, `POST /orders/:id/confirm`, `POST /orders/:id/cancel`）。
- **配布/結合**: 実 `FileKvDriver` と `TcpHttpJsonDriver` を統合するコンパイル済み Rust バイナリ。
