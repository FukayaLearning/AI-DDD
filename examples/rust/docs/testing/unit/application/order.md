# Unit Test Specification — application/services/order, application/dtos/order, application/ports/{inventory,payment,events}

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-021` | `place_order` | Scenario 1-to-1 | Valid `PlaceOrderCommand` | `Ok(Draft)` with computed total and no events | `SCN-ORD-001-01` | `tests/ordering_test.rs` |
| `UT-ORD-022` | `place_order` | Scenario 1-to-1 | Invalid `order_id`, `customer_id`, `product_id`, `quantity`, `unit_amount`, currency, or empty lines | Matching domain validation error without saving | `SCN-ORD-001-02` | `tests/ordering_test.rs` |
| `UT-ORD-023` | `place_order` | Scenario 1-to-1 | Valid command with failing repository | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `tests/ordering_test.rs` |
| `UT-ORD-024` | `get_order` | Equivalence partitioning | Empty ID, missing ID, existing order, overflow total | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `Ok(dto)`, `INVALID_MONEY_AMOUNT` | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-025` | `confirm_order` | Scenario 1-to-1 | Valid Draft order | `Ok(Confirmed)` and one published event | `SCN-ORD-002-01` | `tests/ordering_test.rs` |
| `UT-ORD-026` | `confirm_order` | Scenario 1-to-1 | Missing ID, missing order, already confirmed order | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `INVALID_ORDER_STATE` | `SCN-ORD-002-02` | `tests/ordering_test.rs` |
| `UT-ORD-040` | `confirm_order` compensation | Scenario 1-to-1 | Payment declined after inventory reservation | `Err(PAYMENT_DECLINED)` and inventory released; order remains `Draft` | `SCN-ORD-002-03` | `tests/ordering_test.rs` |
| `UT-ORD-041` | `confirm_order` compensation | Scenario 1-to-1 | Save fails after successful payment | `Err(REPOSITORY_ERROR)` and payment refunded | `SCN-ORD-002-03` | `tests/ordering_test.rs` |
| `UT-ORD-042` | `confirm_order` event publication | Scenario 1-to-1 | Publisher fails | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-002-01` | `tests/ordering_test.rs` |
| `UT-ORD-043` | `cancel_order` | Scenario 1-to-1 | Draft and Confirmed orders | `Ok(Cancelled)`; Confirmed cancellation releases stock and refunds payment | `SCN-ORD-003-01` | `tests/ordering_test.rs` |
| `UT-ORD-044` | `cancel_order` | Scenario 1-to-1 | Missing ID, missing order, already cancelled order | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `INVALID_ORDER_STATE` | `SCN-ORD-003-02` | `tests/ordering_test.rs` |
| `UT-ORD-045` | `cancel_order` compensation | Scenario 1-to-1 | Inventory release or payment refund fails | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-003-01` | `tests/ordering_test.rs` |
| `UT-ORD-046` | `confirm_order` compensation | Scenario 1-to-1 | Inventory release fails after payment failure | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/ordering_test.rs` |
| `UT-ORD-047` | `place_order` event publication | Scenario 1-to-1 | Publisher fails | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-001-01` | `tests/ordering_test.rs` |
| `UT-ORD-048` | `confirm_order` compensation | Scenario 1-to-1 | Payment refund fails after save failure | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `tests/ordering_test.rs` |
| `UT-ORD-049` | `cancel_order` persistence | Scenario 1-to-1 | Save fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `tests/ordering_test.rs` |
| `UT-ORD-050` | `cancel_order` event publication | Scenario 1-to-1 | Publisher fails | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-003-01` | `tests/ordering_test.rs` |
| `UT-ORD-055` | `confirm_order` stock failure | Scenario 1-to-1 | Inventory reservation fails | `Err(INSUFFICIENT_STOCK)` | `SCN-ORD-002-03` | `tests/ordering_test.rs` |
| `UT-ORD-056` | `cancel_order` overflow | Scenario 1-to-1 | Confirmed order whose total overflows | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-003-01` | `tests/ordering_test.rs` |
| `UT-ORD-057` | `get_order` read failure | Scenario 1-to-1 | Repository read fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-058` | `confirm_order` read failure | Scenario 1-to-1 | Repository read fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-002-03` | `tests/ordering_test.rs` |
| `UT-ORD-059` | `cancel_order` read failure | Scenario 1-to-1 | Repository read fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `tests/ordering_test.rs` |
| `UT-ORD-060` | `OrderSummaryDto` | Equivalence partitioning | DTO from a persisted Draft order | Exposes `version`, `can_confirm`, `can_cancel`, and lines | `SCN-ORD-004-01` | `tests/ordering_test.rs` |
| `UT-ORD-064` | `confirm_order` overflow | Scenario 1-to-1 | Order whose total overflows | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-03` | `tests/ordering_test.rs` |
