# Unit Test Specification — application/services/order, application/dtos/order, application/ports/{inventory,payment,events}

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-021` | `PlaceOrder` | Scenario 1-to-1 | Valid `PlaceOrderCommand` | `Ok(Draft)` with computed total and no events | `SCN-ORD-001-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-022` | `PlaceOrder` | Scenario 1-to-1 | Invalid `orderId`, `customerId`, `productId`, `quantity`, `unitAmount`, or empty lines | Matching `DomainError` without saving | `SCN-ORD-001-02` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-023` | `PlaceOrder` | Scenario 1-to-1 | Valid command with failing repository | `Err(REPOSITORY_ERROR)` | `SCN-ORD-001-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-024` | `GetOrder` | Equivalence partitioning | Empty ID, missing ID, existing order, overflow total | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `Ok(dto)`, `INVALID_MONEY_AMOUNT` | `SCN-ORD-004-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-025` | `ConfirmOrder` | Scenario 1-to-1 | Valid Draft order | `Ok(Confirmed)` and one published event | `SCN-ORD-002-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-026` | `ConfirmOrder` | Scenario 1-to-1 | Missing ID, missing order, already confirmed order | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `INVALID_ORDER_STATE` | `SCN-ORD-002-02` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-040` | `ConfirmOrder` compensation | Scenario 1-to-1 | Payment declined after inventory reservation | `Err(PAYMENT_DECLINED)` and inventory released; order remains `Draft` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-041` | `ConfirmOrder` compensation | Scenario 1-to-1 | Save fails after successful payment | `Err(REPOSITORY_ERROR)` and payment refunded | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-042` | `ConfirmOrder` event publication | Scenario 1-to-1 | Publisher fails | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-002-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-043` | `CancelOrder` | Scenario 1-to-1 | Draft and Confirmed orders | `Ok(Cancelled)`; Confirmed cancellation releases stock and refunds payment | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-044` | `CancelOrder` | Scenario 1-to-1 | Missing ID, missing order, already cancelled order | `INVALID_ORDER_ID`, `ORDER_NOT_FOUND`, `INVALID_ORDER_STATE` | `SCN-ORD-003-02` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-045` | `CancelOrder` compensation | Scenario 1-to-1 | Inventory release or payment refund fails | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-046` | `ConfirmOrder` compensation | Scenario 1-to-1 | Inventory release fails after payment failure | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-047` | `PlaceOrder` event publication | Scenario 1-to-1 | Publisher fails | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-001-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-048` | `ConfirmOrder` compensation | Scenario 1-to-1 | Payment refund fails after save failure | `Err(EXTERNAL_TIMEOUT)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-049` | `CancelOrder` persistence | Scenario 1-to-1 | Save fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-050` | `CancelOrder` event publication | Scenario 1-to-1 | Publisher fails | `Err(EVENT_PUBLISH_FAILED)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-055` | `ConfirmOrder` stock failure | Scenario 1-to-1 | Inventory reservation fails | `Err(INSUFFICIENT_STOCK)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-056` | `CancelOrder` overflow | Scenario 1-to-1 | Confirmed order whose total overflows | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-057` | `GetOrder` read failure | Scenario 1-to-1 | Repository read fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-004-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-058` | `ConfirmOrder` read failure | Scenario 1-to-1 | Repository read fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-059` | `CancelOrder` read failure | Scenario 1-to-1 | Repository read fails | `Err(REPOSITORY_ERROR)` | `SCN-ORD-003-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-060` | DTO contract | Compile-time assertion | `OrderUseCases` implementation and DTO fields | DTO carries `Version`, `CanConfirm`, `CanCancel` | `SCN-ORD-004-01` | `internal/application/services/order/order_service_test.go` |
| `UT-ORD-064` | `ConfirmOrder` overflow | Scenario 1-to-1 | Order whose total overflows | `Err(INVALID_MONEY_AMOUNT)` | `SCN-ORD-002-03` | `internal/application/services/order/order_service_test.go` |
