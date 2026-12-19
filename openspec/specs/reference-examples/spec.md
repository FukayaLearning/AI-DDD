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
Each reference example SHALL implement the Ordering Bounded Context using the tactical-pattern × aggregate layout (`domain/shared`, `domain/entities/order`, `domain/value_objects/{shared,order}`, `domain/repositories/order`, `application/{services,ports,dtos}/{order,shared}`, `infrastructure/repositories/order`, `infrastructure/gateways/{inventory,payment}`, `infrastructure/mappers/{order,inventory,payment}`, `infrastructure/drivers/{kv,http}`, `presentation/{controllers,views,i18n}`), assigning IDs to spec headings, test specs, test names, and UseCase implementations. `ai-ddd verify` and `ai-ddd trace --check` MUST pass.

#### Scenario: Traceability matrix is complete for every example
- **GIVEN** each example under `examples/{typescript,python,go,rust}/`
- **WHEN** `ai-ddd trace --target <example> --check` and `ai-ddd verify --target <example>` run
- **THEN** every `REQ` and `SCN` maps to implementation, unit tests, and integration tests under the tactical-pattern folders, exiting with code 0 and zero structure violations

### Requirement: Examples provide test specifications and abnormal-path integration tests
Each example SHALL provide `docs/testing/integration/order-management.md` and per-layer unit test specs. Integration tests SHALL verify normal paths plus invalid inputs, invalid state transitions, insufficient stock, payment declined, external service timeout/unavailable, persistence failures, and missing targets against the distributed executable.

#### Scenario: Payment declined in integration test
- **GIVEN** an example integration test configured with a payment stub returning decline
- **WHEN** confirming a draft order via the Web UI
- **THEN** the response page displays a payment-declined error and the persisted order remains `Draft`

#### Scenario: Storage failure in integration test
- **GIVEN** an example integration test where order storage is configured unwritable
- **WHEN** creating a valid order
- **THEN** the response page displays a persistence error and no order data file is created

### Requirement: Examples demonstrate Japanese localization
Each example SHALL be configured with `locale: { base: "en", supported: ["ja"] }` and maintain Japanese derived translations (`i18n/ja/` and `.ja.md`) for changes, main specs, `docs/domain/`, and test specs. Each example MUST also maintain a stamped `presentation/i18n/translations.lock.json` tracking the `en` base catalog hash and pass `ai-ddd verify`. The Web UI MUST render base locale `en` by default and switch to `ja` via `APP_LOCALE=ja`. Both browser and integration tests MUST verify rendering in both `en` (default) and `ja` (supported).

#### Scenario: Browser test verifies both locales
- **GIVEN** an example Web UI started with mocked UseCases
- **WHEN** headless Chromium renders the order creation page using both `en` (base) and `ja` (supported) catalogs
- **THEN** each locale's catalog strings and HTML `lang` attribute are verified

#### Scenario: Integration test verifies default base locale and supported switch
- **GIVEN** each example executable configured with `locale: { base: "en", supported: ["ja"] }`
- **WHEN** the top page is rendered with defaults (no env var) and with `APP_LOCALE=ja`
- **THEN** default renders `<html lang="en">` with English text and `APP_LOCALE=ja` renders `<html lang="ja">` with Japanese text

#### Scenario: Reference examples maintain Web UI catalog hash lock
- **GIVEN** each reference example under `examples/{typescript,python,go,rust}/`
- **WHEN** `ai-ddd verify --target examples/<lang>` runs
- **THEN** `presentation/i18n/translations.lock.json` exists with a `ja` SHA-256 hash matching the `en` catalog and verification succeeds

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
