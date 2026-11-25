# Unit Test Specification — presentation/controllers/order, presentation/views/order, presentation/i18n

| ID | Design Element | Technique | Input | Expected | Rationale | Automated Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ORD-027` | Order creation form | Branch coverage | Invalid form submission and valid form submission | Error banner on 422; `Draft` order view with total on 200 | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-028` | Confirm action | Branch coverage | Mock `confirm_order` returning `INSUFFICIENT_STOCK` then `Ok(Confirmed)` | Error banner, then `Confirmed` status and disabled confirm button | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-029` | Cancel action | Branch coverage | Mock `cancel_order` returning `REPOSITORY_ERROR` then `Ok(Cancelled)` | Error banner, then `Cancelled` status and both action buttons disabled | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-030` | Detail & 404 routes | Branch coverage | Existing order GET, unknown order GET, unknown route GET, unknown POST/PUT | Order detail DOM, error banner, 404 Not Found views | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-031` | Localized UI catalogs | Headless browser branch | Server started with `ja` and `en` message catalogs | Localized headings/buttons and matching `<html lang>` | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
| `UT-ORD-051` | Multi-line form & input defense | Headless browser & parsing branch | Add-line button, two filled lines, missing/non-numeric/repeated fields | Both lines rendered; missing or invalid input becomes domain validation input, never HTTP 500 | `SCN-ORD-004-01` | `tests/unit/test_ordering.py` |
