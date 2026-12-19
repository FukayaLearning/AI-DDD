# reference-examples Specification

## Purpose
Defines the four reference Ordering Bounded Context implementations under `examples/{typescript,python,go,rust}/` proving OpenSpec-to-DDD traceability, 100% C1 branch coverage outside exclusions, Mock-backed Chromium Web UI testing, and distribution integration testing.

## Requirements

### Requirement: Consistent Ordering domain model across all four languages
Each example under `examples/{typescript,python,go,rust}/` SHALL implement the Ordering Bounded Context using layer-first 4-layer DDD (`domain`, `application`, `infrastructure`, `presentation` plus `main` composition root), `Result<T, E>` error values, and OpenSpec `ddd-driven` artifacts. Each example SHALL encapsulate aggregate and value-object state, separate aggregate creation from reconstitution, define entity equality by identity, and define an explicit domain-event lifecycle.

#### Scenario: Domain invariants enforce business rules via Result
- **GIVEN** an `Order` aggregate with `OrderId`, `Money`, `Quantity`, and `OrderLine` value objects or local entities
- **WHEN** creating an order with empty lines, >5 lines, duplicate product IDs, invalid quantity, or mismatched currency, or cancelling an already cancelled order
- **THEN** the domain returns an `Err(DomainError)` value without throwing domain exceptions

#### Scenario: Aggregate and value-object state cannot be mutated externally
- **GIVEN** an `Order` aggregate and its value objects in any of the four languages
- **WHEN** code outside the aggregate attempts to assign a status, replace lines, or construct an invalid value object without the domain factory
- **THEN** the language's visibility or type system prevents the mutation or construction, or the domain factory rejects it with a typed error

#### Scenario: Creation and reconstitution are separate paths
- **GIVEN** the `Order` factory API
- **WHEN** a caller attempts to create a new order with `Confirmed` or `Cancelled` status, or reconstitute an order with invalid lines or negative version
- **THEN** the new-creation path always initializes `Draft` with empty events and `version = 0`, and only the reconstitution path accepts persisted status and version with invariant validation and empty pending events

#### Scenario: Entity equality uses identity
- **GIVEN** two `Order` instances with the same `OrderId` but different status, lines, version, or events
- **WHEN** the domain compares them for equality
- **THEN** they are equal because equality is defined by `OrderId`, not by all attributes

#### Scenario: Domain events have an explicit lifecycle
- **GIVEN** a confirmed or cancelled order
- **WHEN** the application layer persists the aggregate and invokes `DomainEventPublisher`
- **THEN** the recorded events are pulled/published after successful `save` and cleared from the aggregate, and the persistence mapper does not store transient domain events in database records

#### Scenario: Confirmation uses the post-transition aggregate and defines compensation
- **GIVEN** a draft order being confirmed
- **WHEN** inventory reservation or payment succeeds but a subsequent step or persistence fails, or a confirmed order is cancelled
- **THEN** external calls use the post-transition aggregate's identity (`orderId` idempotency key) and total, and compensation (`releaseStock` / `refund`) is executed before returning or saving

#### Scenario: Optimistic concurrency and error separation
- **GIVEN** an `Order` aggregate with a `version` attribute and separated `DomainError` and `InfrastructureError` types
- **WHEN** a repository `save` detects a version mismatch or a storage/gateway failure occurs
- **THEN** the repository returns a concurrency conflict or `InfrastructureError`, keeping `DomainError` strictly for domain invariant violations

#### Scenario: OrderLine classification matches the model
- **GIVEN** the `OrderLine` type and the ubiquitous-language definition
- **WHEN** the ACL inventory port is invoked
- **THEN** `OrderLine` is classified consistently as a value object or local entity, and the port receives a DTO rather than the aggregate's internal collection

### Requirement: Three-part Infrastructure separation and C1 100% coverage
Each example SHALL split `infrastructure` into pure mappers/ACL converters, minimal branchless `drivers/`, and DI-injected repositories/gateways, achieving 100% C1 branch coverage across all non-excluded code.

#### Scenario: Repository and ACL error handling reach 100% C1 coverage via mock drivers
- **GIVEN** mock implementations of `KeyValueStorageDriver` and `HttpJsonDriver` injected into `DriverOrderRepository`, `InventoryGateway`, and `PaymentGateway`
- **WHEN** the unit test suite runs with C1 branch coverage verification excluding only `infrastructure/drivers/` and `main`
- **THEN** all storage, timeout, insufficient-stock, payment-declined, and mapping branches pass with 100% C1 branch coverage

### Requirement: Presentation Web UI verification via Mock and headless browser
Each example SHALL test its HTML SSR Web UI by launching the real HTTP presentation server with mocked Application UseCases, driving all normal and error flows in headless Chromium (Playwright/CDP), and asserting 100% C1 branch coverage in Presentation code.

#### Scenario: Browser renders normal and abnormal order workflows
- **GIVEN** the Presentation server running with mocked Order UseCases
- **WHEN** headless Chromium submits valid and invalid order creation, confirmation, and cancellation forms and visits non-existent order URLs
- **THEN** rendered DOM elements display the expected order state, totals, disabled/enabled action controls, and error banners, covering 100% of Presentation branches

### Requirement: Examples demonstrate module layout and traceability
各リファレンスサンプルは Ordering Bounded Context を戦術的パターン別×集約細分化構造（`domain/shared`・`domain/entities/order`・`domain/value_objects/{shared,order}`・`domain/repositories/order`・`application/{services,ports,dtos}/{order,shared}`・`infrastructure/repositories/order`・`infrastructure/gateways/{inventory,payment}`・`infrastructure/mappers/{order,inventory,payment}`・`infrastructure/drivers/{kv,http}`・`presentation/{controllers,views,i18n}`）で実装し、仕様見出し・試験仕様書・テスト名・ユースケース実装に ID を付与 SHALL する。`ai-ddd verify` と `ai-ddd trace --check` が成功 MUST する。

#### Scenario: Traceability matrix is complete for every example
- **GIVEN** `examples/{typescript,python,go,rust}/` の各サンプル
- **WHEN** `ai-ddd trace --target <example> --check` および `ai-ddd verify --target <example>` を実行する
- **THEN** 全 `REQ` と `SCN` に戦術的パターン別フォルダ配下の実装・単体テスト・結合テストが対応し、構造違反ゼロで終了コード 0 で終了する

### Requirement: Examples provide test specifications and abnormal-path integration tests
各サンプルは `docs/testing/integration/order-management.md` と層別の単体テスト仕様書を持ち、結合テストは正常系に加え、入力不正、不正状態遷移、在庫不足、決済拒否、外部サービスのタイムアウト・利用不可、永続化障害、対象未存在を配布形態の実行物に対して検証 SHALL する。

#### Scenario: Payment declined in integration test
- **GIVEN** 決済スタブが拒否応答を返すよう構成されたサンプルの結合テスト
- **WHEN** 下書き注文の確定を Web UI 経由で実行する
- **THEN** 応答画面に決済拒否のエラーが表示され、永続化された注文の状態が `Draft` のままであることが検証される

#### Scenario: Storage failure in integration test
- **GIVEN** 注文データ保存先が書き込み不可に構成されたサンプルの結合テスト
- **WHEN** 有効な注文を作成する
- **THEN** 応答画面に永続化エラーが表示され、注文データファイルが作成されないことが検証される

### Requirement: Examples demonstrate Japanese localization
各サンプルは `locale: { base: "en", supported: ["ja"] }` で構成され、変更・メイン仕様・`docs/domain/`・試験仕様書の日本語派生翻訳（`i18n/ja/` および `.ja.md`）を持ち SHALL する。さらに `en` 基調カタログのハッシュを追跡するスタンプ済み `presentation/i18n/translations.lock.json` を保持し、`ai-ddd verify` を通 MUST する。Web UI は既定で基調言語 `en` を表示し、実行時切替（`APP_LOCALE=ja`）で `ja` を表示 MUST する。ブラウザテストおよび結合テストは `en`（既定）と `ja`（サポート言語）の両ロケールで描画を検証 MUST する。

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
Each example SHALL include archived change artifacts that conform to the current `ddd-driven` schema version, and its ubiquitous language, specifications, code identifiers, and tests SHALL use the same domain terms. Specifications SHALL describe observable domain behavior without internal class names, error codes, framework names, or SQL/HTTP details.

#### Scenario: Archived change artifacts match the current schema
- **GIVEN** an example's `openspec/changes/archive/<date>-add-order-management/`
- **WHEN** the archive is inspected
- **THEN** it contains `proposal.md`, `specs/` with `REQ-`/`SCN-` identifiers, `design.md`, `test-plan.md`, and `tasks.md`, plus the `i18n/ja/` translations required by the configured locale

#### Scenario: Ubiquitous language matches code and specifications
- **GIVEN** an example's `docs/domain/ubiquitous-language.md`
- **WHEN** its terms are compared with domain identifiers, specifications, and test names
- **THEN** each domain term maps to the same identifier, `OrderLine` is classified consistently, and no technical construction (such as `Result` or a repository port) is presented as a domain-expert term

#### Scenario: Specification avoids implementation leakage
- **GIVEN** an example's capability specification
- **WHEN** a reviewer inspects its requirements and scenarios
- **THEN** they describe observable domain outcomes in ubiquitous language and do not name internal classes, error codes, storage drivers, or rendering technology
