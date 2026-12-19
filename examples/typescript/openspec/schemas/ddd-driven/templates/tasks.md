# Tasks

Verification tasks MUST be tagged `[verify]` and MUST produce `openspec/changes/<change>/evidence/<task-id>/` with `README.md` (`Task:`, `Commit:`, `Files:`, `Result:`) and either `check.sh` + `result.txt` or `review.md` for context checks. Evidence is committed with the task and preserved unchanged by `openspec archive`.

## 1. Strategic Docs, Test Specifications & Domain Layer TDD (100% C1)

- [ ] 1.1 Update `docs/domain/ubiquitous-language.md` and `docs/domain/context-map.md` and verify terminology matches proposal/specs
- [ ] 1.2 Create or update `docs/testing/unit/<layer>/<module>.md` and `docs/testing/integration/<capability>.md` with `UT-`/`IT-` IDs, techniques, expected results, rationales, and the 7-category abnormal-path checklist
- [ ] 1.3 Write Domain unit tests (each named with its `UT-` ID) for Value Objects, Aggregate invariants, Domain Services, `Result` error branches, and Domain Events, then implement `domain/{entities,value_objects,services,repositories}/<aggregate>/` to 100% C1 branch coverage
- [ ] 1.4 Write Domain unit tests for aggregate/value-object encapsulation, `create`/`reconstitute` separation, identity-based entity equality, value-object self-validation, and event pull/clear lifecycle, then implement the corresponding visibility, factory, and event-lifecycle changes

## 2. Infrastructure Layer 3-Part TDD (100% C1 outside `drivers/`)

- [ ] 2.1 Write unit tests (with `UT-` IDs) for pure Mappers (`infrastructure/mappers/<aggregate|external-context>/`) and ACL converters, then implement them to 100% C1 branch coverage
- [ ] 2.2 Define minimal branchless `infrastructure/drivers/<technology>/` interfaces and raw driver implementations (verify zero `if`/`switch`/`match` branches)
- [ ] 2.3 Write unit tests (with `UT-` IDs) using mock drivers for all abnormal paths (timeouts, conflicts, HTTP errors, storage failures) and implement `infrastructure/repositories/<aggregate>/` and `infrastructure/gateways/<external-context>/` to 100% C1 branch coverage
- [ ] 2.4 Implement optimistic-concurrency version checks in repositories and compensation gateway methods (`releaseStock` / `refund`), with mock-driver tests for version conflicts and compensation failures

## 3. Application Layer Scenario TDD (100% C1)

- [ ] 3.1 Write Application UseCase tests (with `UT-` IDs) mapped 1-to-1 to every OpenSpec `#### Scenario:` using DI mock ports, then implement `application/{services,ports,dtos}/<aggregate|shared>/` (`@implements REQ-...`) to 100% C1 branch coverage
- [ ] 3.2 Add `DomainEventPublisher` port, publish pulled events after successful `save` and clear them, use the post-transition aggregate for external calls, and implement compensation/idempotency with `UT-` tests

## 4. Presentation Layer Mock x Playwright Web UI TDD (100% C1)

- [ ] 4.1 Launch Presentation Web server (`presentation/controllers/<resource>/`) with DI-injected Mock UseCases and localized message catalogs (`presentation/i18n/`; `locale.base` + every `locale.supported`) under coverage instrumentation, and run headless browser (Playwright/Chromium) tests (with `UT-` IDs) across all normal, validation-error, domain-error, system-error, locale, and 404 paths until 100% Presentation C1 coverage (`controllers/` + `views/`) passes

## 5. Governance, Traceability, Distribution & Localization Verification

- [ ] 5.1 [verify] Run `ai-ddd trace --check` and generate `docs/traceability/matrix.md`; evidence: `evidence/5.1/`
- [ ] 5.2 [verify] Execute distribution integration tests (`docker` / `binary` / `library`) covering all `IT-` normal and abnormal cases verifying `infrastructure/drivers/` and `main`; evidence: `evidence/5.2/`
- [ ] 5.3 [verify] Sync translations (`i18n/<locale>/` for change artifacts, `<basename>.<locale>.md` for persistent docs, and `presentation/i18n/translations.lock.json` for Web UI catalogs via `ai-ddd i18n stamp`) when `locale.supported` is not empty, then run `ai-ddd verify`; evidence: `evidence/5.3/`
- [ ] 5.4 [verify] Run each `[verify]` task's `check.sh`, capture `result.txt`, and commit `evidence/<task-id>/` with `README.md`; use `review.md` for context checks; evidence: `evidence/5.4/`

## 6. Multi-Agent Verification & Zero-Context Review

- [ ] 6.1 [verify] Run lightweight execution subagent (`flash`/`flash_lite`) to confirm clean build, 100% C1 unit+browser coverage, traceability, and integration pass; evidence: `evidence/6.1/`
- [ ] 6.2 [verify] Run zero-context independent review subagent (`pro`) over saved artifacts only (spec alignment, Ubiquitous Language consistency, test specs, localization, and C1 governance audit); evidence: `evidence/6.2/`
