<!-- ai-ddd-translation: source=context-map.md sha256=ba9a32102805011ea5e71018a64df127ba5c762a92b825b36f05d9831c9d4e05 locale=ja -->

# コンテキストマップ — ordering

- **所有する境界づけられたコンテキスト**: `ordering` (本リポジトリ: `ordering_rs`)
- **コアドメイン**: `ordering` — 注文ライフサイクル、不変条件、確定ポリシーが差別化要素である。
- **汎用/支援サブドメイン**: `inventory` と `payment` は別リポジトリが所有する外部コンテキストである。
- **共有カーネル**: 現時点ではなし。将来のコンテキスト間モデルサブセットはチーム間で明示的に合意し、ここに記録する。
- **リポジトリ間 OpenSpec 連携**: `T.B.D.`

## 外部コンテキストとの関係

| 上流 / 外部コンテキスト | リポジトリ | 関係 | 下流パターン | ドメインポート / ACL | 状態 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `inventory` | 別リポジトリ | Customer/Supplier（`inventory` が上流、`ordering` が下流） | 腐敗防止層 | `InventoryPort` (`application/ports/inventory/`) / `InventoryGateway` (`infrastructure/gateways/inventory/`) | `T.B.D.` (リポジトリ間仕様連携) |
| `payment` | 別リポジトリ | Customer/Supplier（`payment` が上流、`ordering` が下流） | 腐敗防止層 | `PaymentPort` (`application/ports/payment/`) / `PaymentGateway` (`infrastructure/gateways/payment/`) | `T.B.D.` (リポジトリ間仕様連携) |

## 関係の決定

- **腐敗防止層を採用**する理由は、外部モデル（在庫引当、決済捕捉）を `ordering` モデルに漏らさないためである。ゲートウェイが HTTP ステータスとペイロードを `InfrastructureError` に変換する。
- **Conformist を却下**する理由は、注文ライフサイクルを在庫や決済の API に制約されてはならないためである。
- **Separate Ways を却下**する理由は、確定に在庫引当と決済捕捉が必要なためである。
- **Published Language / Open Host Service**: `T.B.D.`。外部コンテキストが安定した公開プロトコルを提供する場合、ACL 変換の一部を置き換えられる。
