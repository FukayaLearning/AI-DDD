# Unit Test Specification — presentation/controllers/order, presentation/views/order, presentation/i18n

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-027` | Order creation form | Headless browser branch | Invalid form submission & valid form submission | Error banner on 422; `Draft` order view with total on 200 | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-028` | Confirm action | Headless browser branch | Mock `ConfirmOrder` returning `INSUFFICIENT_STOCK` then `Ok(Confirmed)` | Error banner, then `Confirmed` status and disabled confirm button | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-029` | Cancel action | Headless browser branch | Mock `CancelOrder` returning `REPOSITORY_ERROR` then `Ok(Cancelled)` | Error banner, then `Cancelled` status and both action buttons disabled | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-030` | Detail, route, and input-defense branches | Headless browser & HTTP branch | Existing order GET, unknown order GET, unknown route, malformed/missing/non-numeric form fields | Order detail DOM, error banners, 404 views, and 422 with parsed invalid values | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-031` | Localized UI catalogs | Headless browser branch | Server started with `ja` and `en` message catalogs | Localized headings/buttons and matching `<html lang>` | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
| `UT-ORD-051` | Multi-line form | Headless browser branch | Add-line button, two filled lines, and maximum of five lines | Both lines rendered in the detail view; rows capped at five | `SCN-ORD-004-01` | `internal/presentation/controllers/order/order_controller_test.go` |
