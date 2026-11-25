# Unit Test Specification — domain/entities/order, domain/value_objects/shared, domain/value_objects/order

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-001` | `OrderId` | Equivalence partitioning | Whitespace / non-string / trimmed string | `Err(INVALID_ORDER_ID)` or `ValueError`; `Ok` with trimmed value | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-002` | `CustomerId` | Equivalence partitioning | Whitespace / non-string / trimmed string | `Err(INVALID_CUSTOMER_ID)` or `ValueError`; `Ok` with trimmed value | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-003` | `ProductId` | Equivalence partitioning | Empty / non-string / trimmed string | `Err(INVALID_PRODUCT_ID)` or `ValueError`; `Ok` with trimmed value | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-004` | `Quantity` | Boundary value analysis | `0`, `1`, `100`, `101`, `1.5`, `True`, `"1"` | `Ok` for integer `1..100`, `Err`/`ValueError` otherwise | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-005` | `Money` | Boundary value analysis | `-1`, `10.5`, `True`, `"10"`, `0 JPY`, `MAX_SAFE_INTEGER JPY`, `5 USD`, `5 EUR` | `Err`/`ValueError` for invalid amount or currency, `Ok` otherwise | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-006` | `Money` arithmetic | Equivalence partitioning | `multiply_money`, `add_money` same and different currency | Correct product/sum or `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-007` | `Order.create` (0 lines) | Boundary value analysis | Empty line tuple | `Err(EMPTY_ORDER_LINES)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-008` | `Order.create` (6 lines) | Boundary value analysis | 6 unique order lines | `Err(TOO_MANY_ORDER_LINES)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-009` | `Order.create` (duplicate) | Error guessing | Two lines with identical `ProductId` | `Err(DUPLICATE_PRODUCT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-010` | `Order.create` (currency) | Error guessing | Lines mixing `JPY` and `USD` | `Err(CURRENCY_MISMATCH)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-011` | `Order.create` (valid) | Equivalence partitioning | 1..5 valid lines | `Ok(Draft)` with accurate `total_amount()` | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-012` | `Order.confirm` | State transition | `Draft -> Confirmed`, second `confirm()` | `Confirmed` + `OrderConfirmedEvent`; second call returns `INVALID_ORDER_STATE` | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-013` | `Order.cancel` | State transition | `Confirmed -> Cancelled`, second `cancel()` | `Cancelled` + `OrderCancelledEvent`; second call returns `INVALID_ORDER_STATE` | `SCN-ORD-003-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-032` | Value-object construction | Error guessing | Direct invalid construction of IDs, `Quantity`, `Money` | Constructor raises `ValueError` before an invalid value can circulate | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-033` | Factory separation | Equivalence partitioning | `Order.create` vs `Order.reconstitute`; invalid version/status/lines; direct construction | New orders are always `Draft`/version 0/empty events; reconstitution validates invariants; direct construction raises `TypeError` | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-034` | Entity identity equality | Equivalence partitioning | Same `OrderId` with different state / different `OrderId` / non-Order | Equality and hash by `OrderId` only | `SCN-ORD-001-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-035` | Event lifecycle | State transition | `pull_events()` twice and `clear_events()` | Events are pulled once and cleared | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-036` | Transition predicates | State transition | `can_confirm()` / `can_cancel()` across states | Correct predicate values | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-037` | Forged `OrderLine` | Error guessing | Invalid `ProductId` in a line-like object | `Err(INVALID_PRODUCT_ID)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-038` | Money overflow | Boundary value analysis | `MAX_SAFE_INTEGER` addition/multiplication | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-039` | Forged Quantity/Money | Error guessing | Invalid `Quantity` / `Money` in a line-like object | `Err(INVALID_QUANTITY)` / `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-052` | `total_amount` addition overflow | Boundary value analysis | Two lines whose sum overflows | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-053` | Value-object equality | Equivalence partitioning | Equal and unequal value objects | Attribute equality | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-054` | `create_money` factory | Equivalence partitioning | Valid, negative, and unsafe amounts | `Ok` / `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
| `UT-ORD-063` | Confirm with overflowing total | Boundary value analysis | Confirming an order whose total overflows | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-069` | `total_amount` multiplication overflow | Boundary value analysis | Unit price `MAX_SAFE_INTEGER` with quantity 2 | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-001-02` | `tests/unit/test_ordering.py` |
