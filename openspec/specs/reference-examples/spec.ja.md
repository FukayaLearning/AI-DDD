<!-- ai-ddd-translation: source=spec.md sha256=427c083fb6c01b6743406b0c410091049cee4d8c78720a46f9e763a7fb120ca9 locale=ja -->

# reference-examples 仕様

## 目的
OpenSpec から DDD へのトレーサビリティ、除外外での C1 分岐カバレッジ 100%、Mock バックエンドの Chromium Web UI テスト、および配布形態別結合テストを実証する `examples/{typescript,python,go,rust}/` 配下の 4 つの Ordering Bounded Context リファレンス実装を定義する。

## 要件

### Requirement: Consistent Ordering domain model across all four languages
`examples/{typescript,python,go,rust}/` の各サンプルは、レイヤーファースト 4 層 DDD（`domain`, `application`, `infrastructure`, `presentation` + `main` コンポジションルート）、`Result<T, E>` エラー値、および OpenSpec `ddd-driven` アーティファクトを用いて Ordering Bounded Context を実装しなければならない（SHALL）。各サンプルは、集約と値オブジェクトの状態カプセル化、生成と再構築の分離、同一性によるエンティティ等価比較、および明示的なドメインイベントライフサイクルを実装しなければならない（SHALL）。

#### Scenario: Domain invariants enforce business rules via Result
- **GIVEN** `OrderId`, `Money`, `Quantity`, `OrderLine`（値オブジェクトまたはローカルエンティティ）を持つ `Order` 集約
- **WHEN** 明細空、5 行超、商品 ID 重複、不正数量、通貨不一致での注文作成、または取消済み注文の再取消を行う
- **THEN** ドメイン例外を投げずに `Err(DomainError)` 値を返す

#### Scenario: Aggregate and value-object state cannot be mutated externally
- **GIVEN** 4 言語いずれかの `Order` 集約と値オブジェクト
- **WHEN** 集約外コードが状態代入、明細置換、またはドメインファクトリを介さない不正値オブジェクト構築を試みる
- **THEN** 言語の可視性・型システムまたはドメインファクトリが型付きエラーで拒否する

#### Scenario: Creation and reconstitution are separate paths
- **GIVEN** `Order` のファクトリ API
- **WHEN** 呼び出し元が `Confirmed`/`Cancelled` での新規生成、または不正明細・負の `version` での再構築を試みる
- **THEN** 新規生成は常に `Draft`・空イベント・`version = 0` で初期化され、永続化済み状態と `version` を受け取るのは不変条件検証付き・未発行イベント空の再構築経路のみである

#### Scenario: Entity equality uses identity
- **GIVEN** 同一 `OrderId` だが状態・明細・`version`・イベントが異なる 2 つの `Order`
- **WHEN** ドメインが等価比較する
- **THEN** 全属性ではなく `OrderId` で比較するため等しいと判定される

#### Scenario: Domain events have an explicit lifecycle
- **GIVEN** 確定または取消済みの注文
- **WHEN** アプリケーション層が集約を永続化し `DomainEventPublisher` を呼び出す
- **THEN** 記録されたイベントは `save` 成功後に取得・発行され集約からクリアされ、永続化マッパーは一時的なドメインイベントを DB レコードに保存しない

#### Scenario: Confirmation uses the post-transition aggregate and defines compensation
- **GIVEN** 確定処理中の下書き注文
- **WHEN** 在庫確保や決済が成功した後に後続ステップまたは永続化が失敗する、あるいは確定済み注文を取り消す
- **THEN** 外部呼び出しは遷移後集約の同一性（`orderId` 冪等キー）と合計金額を用い、返却/保存前に補償処理（`releaseStock` / `refund`）を実行する

#### Scenario: Optimistic concurrency and error separation
- **GIVEN** `version` 属性を持つ `Order` 集約と分離された `DomainError` / `InfrastructureError`
- **WHEN** リポジトリ `save` がバージョン不一致またはストレージ/ゲートウェイ障害を検出する
- **THEN** 競合または `InfrastructureError` を返し、`DomainError` はドメイン不変条件違反のみに限定する

#### Scenario: OrderLine classification matches the model
- **GIVEN** `OrderLine` 型とユビキタス言語定義
- **WHEN** ACL 在庫ポートを呼び出す
- **THEN** `OrderLine` は値オブジェクトまたはローカルエンティティとして一貫して分類され、ポートには集約内部コレクションではなく DTO が渡される

### Requirement: Three-part Infrastructure separation and C1 100% coverage
各サンプルは `infrastructure` を純粋マッパー/ACL 変換、最小・分岐なし `drivers/`、DI リポジトリ/ゲートウェイの 3 部構成に分割し、除外外コードで C1 分岐カバレッジ 100% を達成しなければならない（SHALL）。

#### Scenario: Repository and ACL error handling reach 100% C1 coverage via mock drivers
- **GIVEN** `DriverOrderRepository`, `InventoryGateway`, `PaymentGateway` に注入した `KeyValueStorageDriver` / `HttpJsonDriver` モック
- **WHEN** `infrastructure/drivers/` と `main` のみを除外して C1 分岐カバレッジ検証付き単体テストを実行する
- **THEN** ストレージ、タイムアウト、在庫不足、決済拒否、マッピングの全分岐が C1 100% で合格する

### Requirement: Presentation Web UI verification via Mock and headless browser
各サンプルはモック化した Application UseCase で実際の HTTP プレゼンテーションサーバーを起動し、ヘッドレス Chromium（Playwright/CDP）で正常・異常フローを操作し、Presentation コードの C1 分岐カバレッジ 100% を検証しなければならない（SHALL）。

#### Scenario: Browser renders normal and abnormal order workflows
- **GIVEN** モック Order UseCase で動作中のプレゼンテーションサーバー
- **WHEN** ヘッドレス Chromium が正常/異常な作成・確定・取消フォームを送信し、存在しない注文 URL を開く
- **THEN** 描画された DOM に期待される注文状態、合計、操作可否、エラーバナーが表示され、Presentation 分岐を 100% カバーする

### Requirement: Examples demonstrate module layout and traceability
各リファレンスサンプルは Ordering Bounded Context を戦術的パターン別×集約細分化構造（`domain/shared`・`domain/entities/order`・`domain/value_objects/{shared,order}`・`domain/repositories/order`・`application/{services,ports,dtos}/{order,shared}`・`infrastructure/repositories/order`・`infrastructure/gateways/{inventory,payment}`・`infrastructure/mappers/{order,inventory,payment}`・`infrastructure/drivers/{kv,http}`・`presentation/{controllers,views,i18n}`）で実装し、仕様見出し・試験仕様書・テスト名・ユースケース実装に ID を付与しなければならない（SHALL）。`ai-ddd verify` と `ai-ddd trace --check` が成功しなければならない（MUST）。

#### Scenario: Traceability matrix is complete for every example
- **GIVEN** `examples/{typescript,python,go,rust}/` の各サンプル
- **WHEN** `ai-ddd trace --target <example> --check` および `ai-ddd verify --target <example>` を実行する
- **THEN** 全 `REQ` と `SCN` に戦術的パターン別フォルダ配下の実装・単体テスト・結合テストが対応し、構造違反ゼロで終了コード 0 で終了する

### Requirement: Examples provide test specifications and abnormal-path integration tests
各サンプルは `docs/testing/integration/order-management.md` と層別の単体テスト仕様書を持ち、結合テストは正常系に加え、入力不正、不正状態遷移、在庫不足、決済拒否、外部サービスのタイムアウト・利用不可、永続化障害、対象未存在を配布形態の実行物に対して検証しなければならない（SHALL）。

#### Scenario: Payment declined in integration test
- **GIVEN** 決済スタブが拒否応答を返すよう構成されたサンプルの結合テスト
- **WHEN** 下書き注文の確定を Web UI 経由で実行する
- **THEN** 応答画面に決済拒否のエラーが表示され、永続化された注文の状態が `Draft` のままであることが検証される

#### Scenario: Storage failure in integration test
- **GIVEN** 注文データ保存先が書き込み不可に構成されたサンプルの結合テスト
- **WHEN** 有効な注文を作成する
- **THEN** 応答画面に永続化エラーが表示され、注文データファイルが作成されないことが検証される

### Requirement: Examples demonstrate Japanese localization
各サンプルは `locale: { base: "en", supported: ["ja"] }` で構成され、変更・メイン仕様・`docs/domain/`・試験仕様書の日本語派生翻訳（`i18n/ja/` および `.ja.md`）を持たなければならない（SHALL）。さらに `en` 基調カタログのハッシュを追跡するスタンプ済み `presentation/i18n/translations.lock.json` を保持し、`ai-ddd verify` を通さなければならない（MUST）。Web UI は既定で基調言語 `en` を表示し、実行時切替（`APP_LOCALE=ja`）で `ja` を表示しなければならない（MUST）。ブラウザテストおよび結合テストは `en`（既定）と `ja`（サポート言語）の両ロケールで描画を検証しなければならない（MUST）。

#### Scenario: Browser test verifies both locales
- **GIVEN** モック UseCase を注入して起動したサンプルの Web UI
- **WHEN** ヘッドレスブラウザで `en`（基調言語）と `ja`（サポート言語）それぞれのカタログで注文作成画面を表示する
- **THEN** 各ロケールのカタログ文言と HTML 言語属性が表示されることを検証する

#### Scenario: Integration test verifies default base locale and supported switch
- **GIVEN** `locale: { base: "en", supported: ["ja"] }` で構成された各リファレンスサンプルの実行物
- **WHEN** 既定設定（環境変数未指定）と `APP_LOCALE=ja` 指定のそれぞれでトップ画面を表示する
- **THEN** 既定では `<html lang="en">` と英語文言、`APP_LOCALE=ja` 指定時は `<html lang="ja">` と日本語文言が表示される

#### Scenario: Reference examples maintain Web UI catalog hash lock
- **GIVEN** `examples/{typescript,python,go,rust}/` の各リファレンスサンプル
- **WHEN** `ai-ddd verify --target examples/<lang>` を実行する
- **THEN** 各サンプルに `presentation/i18n/translations.lock.json` が存在し、`en` カタログと一致する `ja` の SHA-256 ハッシュが記録されて検証が成功する

### Requirement: Examples demonstrate schema-compliant archives and language consistency
各サンプルは現在の `ddd-driven` スキーマバージョンに準拠したアーカイブ済み変更アーティファクトを含み、ユビキタス言語・仕様・コード識別子・テストで同じドメイン用語を使用しなければならない（SHALL）。仕様は内部クラス名・エラーコード・フレームワーク名・SQL/HTTP 詳細を含めず、観測可能なドメイン振る舞いを記述しなければならない（SHALL）。

#### Scenario: Archived change artifacts match the current schema
- **GIVEN** サンプルの `openspec/changes/archive/<date>-add-order-management/`
- **WHEN** アーカイブを検査する
- **THEN** `proposal.md`、`REQ-`/`SCN-` 付き `specs/`、`design.md`、`test-plan.md`、`tasks.md`、および設定ロケールに必要な `i18n/ja/` 翻訳が含まれている

#### Scenario: Ubiquitous language matches code and specifications
- **GIVEN** サンプルの `docs/domain/ubiquitous-language.md`
- **WHEN** その用語をドメイン識別子・仕様・テスト名と比較する
- **THEN** 各ドメイン用語が同じ識別子に対応し、`OrderLine` が一貫して分類され、`Result` やリポジトリポート等の技術構成がドメインエキスパート用語として混入していない

#### Scenario: Specification avoids implementation leakage
- **GIVEN** サンプルの capability 仕様
- **WHEN** レビュワーが要件とシナリオを検査する
- **THEN** ユビキタス言語で観測可能なドメイン結果を記述しており、内部クラス名・エラーコード・ストレージドライバ・描画技術を含んでいない
