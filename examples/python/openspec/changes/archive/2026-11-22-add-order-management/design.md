# Design

## Strategic DDD Alignment

- **Bounded Context**: `ordering`
- **Core Domain**: `ordering`; `inventory` / `payment` are Generic/Supporting Subdomains in separate repositories.
- **Distillation**: order lifecycle and invariants are the differentiating core; external contexts are isolated behind ACL ports.
- **Ubiquitous Language Updates**: Synced to `docs/domain/ubiquitous-language.md`.
- **Context Map & External Integration**: Synced to `docs/domain/context-map.md` (Customer/Supplier direction and downstream ACL; cross-repo OpenSpec linking: `T.B.D.`).
- **Shared Kernel**: none currently; `domain/shared/` is shared in-context code, not a Shared Kernel.

## Tactical Domain Model (`src/domain/`)

- **Value Objects**: `OrderId`, `CustomerId`, `ProductId`, `Money` (`JPY` | `USD`, `add`, `multiply`) in `src/domain/value_objects/shared/`; `Quantity` (1..100) in `src/domain/value_objects/order/`. All are immutable, self-validating dataclasses/factories that reject direct invalid construction.
- **Entities & Aggregate Roots**: `Order` aggregate root (`Draft` | `Confirmed` | `Cancelled`) in `src/domain/entities/order/`. `OrderLine` is an aggregate-internal Value Object. Invariants: 1..5 lines, no duplicate `ProductId`, single currency across lines, `confirm()` only from `Draft`, `cancel()` forbidden from `Cancelled`.
- **Aggregate Encapsulation**: state is private; behavior and read-only properties are exposed. External code cannot assign status or replace lines.
- **Factory: Create vs Reconstitute**: `Order.create` always initializes `Draft`, `version = 0`, and empty events; `Order.reconstitute` accepts persisted status/version and validates invariants.
- **Entity Identity**: `Order` equality and hash are defined by `OrderId` only; value objects use attribute equality.
- **Value Object Validation**: value objects validate invariants in their constructors and factories; `Order.create`/`reconstitute` also reject forged line values.
- **Domain Events**: `OrderConfirmedEvent`, `OrderCancelledEvent`; `pull_events()`/`clear_events()` expose a transient event lifecycle.
- **Domain Event Lifecycle**: the application publishes pulled events through `DomainEventPublisher` after a successful save; the mapper does not persist transient events.
- **Cross-Aggregate Consistency & Compensation**: confirmation reserves stock, charges payment, saves, then publishes; failures release stock or refund payment. Cancellation of a confirmed order releases stock and refunds before saving. `order_id` is the idempotency key.
- **Optimistic Concurrency**: `Order.version` is persisted and repositories reject stale saves with `CONFLICT`.
- **Domain Ports**: `OrderRepository` in `src/domain/repositories/order/`; `InventoryPort`, `PaymentPort`, and `DomainEventPublisher` in `src/application/ports/{inventory,payment,events}/`.
- **Error Modeling**: `DomainError` (invariant violations) is separated from `InfrastructureError` (storage/external failures); use cases return `Result<T, OrderError>`.

## 4-Layer Architecture & Infrastructure 3-Part Separation

- **Dependency Rule**: `presentation -> application -> domain <- infrastructure`; `presentation` never imports `infrastructure`; `src/main.py` wires DI.
- **Infrastructure Split**:
  1. **Pure Mapper (`src/infrastructure/mappers/order/order_mapper.py`)**: `to_order_record` / `from_order_record` pure transformations tested without mocks; no event persistence.
  2. **Minimal Branchless Drivers (`src/infrastructure/drivers/kv/`, `src/infrastructure/drivers/http/`)**: Raw JSON file KV read/write and raw `urllib` HTTP POST ONLY; zero `if`/`elif`/`else` branches.
  3. **DI Repository & Gateways (`src/infrastructure/repositories/order/`, `src/infrastructure/gateways/{inventory,payment,events}/`)**: Accept driver interfaces via DI and handle missing keys, malformed JSON, version conflicts, timeouts, stock shortages, payment declines, and event publication.
- **Presentation (`src/presentation/controllers/order/` + `src/presentation/views/order/`)**: SSR Web UI controller accepting `OrderUseCases` via DI and pure view rendering functions; verified via Mock + Headless Chromium browser flows.

## Unit-Test Exclusions & C1 100% Coverage Governance

- **Target outside exclusions**: **100% C1 (branch) coverage mandatory**.
- **Inline ignore directives**: Zero allowed (`ai-ddd verify` enforces).
- **Authorized Exclusions (`pyproject.toml` & `scripts/run_c1_coverage.py`)**:
  - `src/infrastructure/drivers/`: Branchless `FileKvDriver` and `UrllibHttpJsonDriver` (verified in integration test).
  - `src/main.py`: Composition root wiring DI and HTTP startup (verified in integration test).

## Distribution & Integration Test Plan

- **Distribution Mode**: `binary` (standalone Python process).
- **Integration Verification**: `scripts/test-integration.sh` starts stub inventory/payment HTTP servers and spawns the real `python3 -m src.main` process using `FileKvDriver` and `UrllibHttpJsonDriver`, exercising create (1..5 lines) -> confirm -> cancel over real HTTP and disk storage, including compensation and version persistence.
