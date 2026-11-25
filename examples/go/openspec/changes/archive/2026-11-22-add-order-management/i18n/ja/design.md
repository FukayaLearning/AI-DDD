<!-- ai-ddd-translation: source=../../design.md sha256=7dae319110da3eddf45b142e449427137fbeba5ede5bc918f3d0c2eab06babea locale=ja -->

# 設計

## 戦略的 DDD の整合

- **境界づけられたコンテキスト**: `ordering`
- **コアドメイン**: `ordering`。`inventory` / `payment` は別リポジトリの汎用/支援サブドメインである。
- **蒸留**: 注文ライフサイクルと不変条件が差別化要素の中核であり、外部コンテキストは ACL ポートの背後に隔離する。
- **ユビキタス言語の更新**: `docs/domain/ubiquitous-language.md` と同期。
- **コンテキストマップと外部連携**: `docs/domain/context-map.md` と同期（Customer/Supplier の方向と下流側 ACL、リポジトリ間 OpenSpec 連携は `T.B.D.`）。
- **共有カーネル**: 現時点ではなし。`domain/shared/` はコンテキスト内の共有コードであり、共有カーネルではない。

## 戦術的ドメインモデル（`internal/domain/`）

- **値オブジェクト**: `OrderId`、`CustomerId`、`ProductId`、`Money`（`JPY` | `USD`、`AddMoney`、`MultiplyMoney`）を `internal/domain/value_objects/shared/` に、`Quantity`（1..100）を `internal/domain/value_objects/order/` に置く。すべて不変・自己検証型で、非公開フィールド、`New*` ファクトリ、読み取りアクセサ、`Equals` を持つ。
- **エンティティと集約ルート**: `Order` 集約ルート（`Draft` | `Confirmed` | `Cancelled`）を `internal/domain/entities/order/` に置く。`OrderLine` は集約内の値オブジェクトである。不変条件: 1〜5 明細、`ProductId` の重複なし、明細間の通貨一致、`Confirm()` は `Draft` からのみ、`Cancel()` は `Cancelled` では禁止。
- **集約のカプセル化**: 状態は非公開とし、振る舞いと読み取りアクセサのみ公開する。外部コードは状態の代入や明細の置換を行えない。
- **Factory: 生成と再構築**: `NewOrder` は常に `Draft`、`version = 0`、イベント空で初期化する。`RehydrateOrder` は永続化された status/version を受け取り、不変条件を検証する。
- **Entity の同一性**: `Order` の等価性は `OrderId` のみで定義する。値オブジェクトは属性で等価判定する。
- **値オブジェクトの検証**: 値オブジェクトはファクトリで不変条件を検証する。`NewOrder`/`RehydrateOrder` もゼロ値の偽造明細を拒否する。
- **ドメインイベント**: `OrderConfirmedEvent`、`OrderCancelledEvent`。`PullEvents()`/`ClearEvents()` が一時的なイベントライフサイクルを提供する。
- **ドメインイベントのライフサイクル**: アプリケーションは保存成功後に `DomainEventPublisher` 経由で引き出したイベントを発行する。マッパーは一時イベントを永続化しない。
- **集約横断の整合性と補償**: 確定は在庫引当、決済、保存、発行の順に行い、失敗時は在庫解放または返金を行う。確定済み注文の取消は保存前に在庫解放と返金を行う。`orderId` を冪等キーとする。
- **楽観的並行性**: `Order.version` を永続化し、リポジトリは古い保存を `CONFLICT` で拒否する。
- **ドメインポート**: `OrderRepository` を `internal/domain/repositories/order/` に、`InventoryPort`、`PaymentPort`、`DomainEventPublisher` を `internal/application/ports/{inventory,payment,events}/` に置く。
- **エラーモデリング**: `DomainError`（不変条件違反）と `InfrastructureError`（永続化・外部障害）を分離し、ユースケースは `Result<T, OrderError>` を返す。

## 4 層アーキテクチャとインフラの 3 分割

- **依存規則**: `presentation -> application -> domain <- infrastructure`。`presentation` は `infrastructure` を import しない。`cmd/server/main.go` が DI を配線する。
- **インフラの分割**:
  1. **純粋マッパー（`internal/infrastructure/mappers/order/order_mapper.go`）**: `ToOrderRecord` / `FromOrderRecord` の純粋変換。モック不要で試験し、イベントは永続化しない。
  2. **最小限の分岐のないドライバ（`internal/infrastructure/drivers/kv/`、`internal/infrastructure/drivers/http/`）**: 生の JSON ファイル KV 読み書きと生の HTTP POST のみ。`if`/`switch` 分岐はゼロ。
  3. **DI リポジトリとゲートウェイ（`internal/infrastructure/repositories/order/`、`internal/infrastructure/gateways/{inventory,payment,events}/`）**: ドライバインタフェースを DI で受け取り、キー未存在、壊れた JSON、version 競合、タイムアウト、在庫不足、決済拒否、イベント発行を扱う。
- **プレゼンテーション（`internal/presentation/controllers/order/` + `internal/presentation/views/order/`）**: `OrderUseCases` を DI で受け取る Web UI コントローラと純粋なビュー描画関数。Mock + ヘッドレス Chromium のブラウザフローで検証する。

## 単体試験の除外と C1 100% カバレッジ統治

- **除外対象外の目標**: **100% C1（分岐）カバレッジ必須**。
- **インライン除外指令**: 一切禁止（`ai-ddd verify` が強制）。
- **許可される除外**:
  - `internal/infrastructure/drivers/**`: 分岐のない `FileKvDriver` と `NetHttpJsonDriver`（結合試験で検証）。
  - `cmd/server/main.go`: DI 配線と HTTP 起動のコンポジションルート（結合試験で検証）。

## 配布と結合試験計画

- **配布形態**: `binary`（`cmd/server`）。
- **結合検証**: `scripts/test-integration.sh` が在庫・決済のスタブ HTTP サーバーを起動し、実 `cmd/server` バイナリを `FileKvDriver` と `NetHttpJsonDriver` で実行して、実 HTTP とディスク保存を介して作成（1〜5 明細）-> 確定 -> 取消を検証する。補償と version 永続化も含む。
