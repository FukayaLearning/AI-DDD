<!-- ai-ddd-translation: source=ubiquitous-language.md sha256=a4b87fee7fea0c667e02b41ad3bc861a8bd88ba8d30c1d20e848e0ec11cb3b2d locale=ja -->

# ユビキタス言語 — ordering

> 単一境界づけられたコンテキストリポジトリ: **ordering-rs** (`ordering`, `ORD`)
> ここに定義されたすべてのドメイン用語は OpenSpec 仕様、ドメインコード、テストの識別子と一致させること。

## ドメイン用語

| Term (English Identifier) | ドメイン上の意味 | 層 / パターン | 備考 |
| :--- | :--- | :--- | :--- |
| `Order` | 顧客注文を表す集約ルート | Domain Entity | `domain/entities/order/`。状態: `Draft`, `Confirmed`, `Cancelled`。楽観的並行性の `version` を保持 |
| `OrderLine` | 注文内の単一商品明細 | 集約内 Value Object | `domain/entities/order/`。`ProductId`, `Quantity`, 単価 `Money` を保持。自身の同一性は持たない |
| `OrderId` | `Order` の一意識別子 | Domain Shared VO | `domain/value_objects/shared/`。空でないトリム済み文字列 |
| `CustomerId` | 注文顧客の識別子 | Domain Shared VO | `domain/value_objects/shared/`。空でないトリム済み文字列 |
| `ProductId` | 注文商品の識別子 | Domain Shared VO | `domain/value_objects/shared/`。`Order` 内で一意 |
| `Money` | 整数最小単位の金額 + `Currency` (`JPY` / `USD`) | Domain Shared VO | `domain/value_objects/shared/`。非負。演算時は同一通貨とオーバーフローを検証 |
| `Quantity` | 注文明細の数量 | Domain Order VO | `domain/value_objects/order/`。`1..100` の整数 |
| `OrderStatus` | `Order` のライフサイクル状態 | Domain Order VO | `Draft` / `Confirmed` / `Cancelled` |
| `Currency` | 通貨 | Domain Shared VO | `JPY` / `USD` |
| `OrderConfirmedEvent` | `Draft -> Confirmed` 遷移時に記録されるイベント | Domain Order Event | `orderId` と `totalAmount` を含む |
| `OrderCancelledEvent` | `Cancelled` 遷移時に記録されるイベント | Domain Order Event | `orderId` と `previousStatus` を含む |

## 技術用語（ドメイン専門家の語彙ではない）

- `DomainResult<T, E>`: 全層で使う明示的な成功または型付き失敗の値。
- `DomainError`: ドメイン不変条件の違反。
- `InfrastructureError`: 永続化または外部サービスの障害。
- `OrderError`: `DomainError` と `InfrastructureError` をまとめた enum。
- `OrderRepository`: ドメインが所有する永続化ポート。
- `InventoryPort` / `PaymentPort`: 外部コンテキスト向けのアプリケーションポート（ACL）。
- `DomainEventPublisher`: pull したドメインイベントを発行するアプリケーションポート。
- `OrderSummaryDto` / `PlaceOrderCommand`: アプリケーション DTO。
