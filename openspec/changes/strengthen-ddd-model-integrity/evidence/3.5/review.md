# Context Review: task 3.5

- Task commit: `d1827b0`
- Evidence command: `./check.sh`
- Archive: `examples/typescript/openspec/changes/archive/2026-11-22-add-order-management/`

| Viewpoint | Files | Expected | Observed | Result | Reproduce |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Governance | `examples/typescript/src/**`, `examples/typescript/openspec/**` | `ai-ddd verify` exits 0 | PASS: 24 source files, 2 driver files | PASS | `node bin/ai-ddd.js verify --target examples/typescript` |
| Traceability | `examples/typescript/docs/traceability/matrix.md` | `ai-ddd trace --check` exits 0 | Generated 4 REQ, 9 SCN, 79 cases | PASS | `node bin/ai-ddd.js trace --target examples/typescript --check` |
| Archive structure | `archive/.../` | proposal, design, tasks, test-plan, spec, `i18n/ja/` | All 10 required files present | PASS | `for f in proposal.md design.md tasks.md test-plan.md specs/ordering/order-management/spec.md i18n/ja/...; do test -f "$f"; done` |
| REQ/SCN IDs | `archive/.../specs/ordering/order-management/spec.md` | `REQ-ORD-NNN` and `SCN-ORD-NNN-NN` | Both present | PASS | `grep -qE 'REQ-ORD-[0-9]{3}' ... && grep -qE 'SCN-ORD-[0-9]{3}-[0-9]{2}' ...` |
| Spec leakage | `archive/.../specs/ordering/order-management/spec.md` | No `class`, `function`, `interface`, `SQL`, `HTTP`, `Result<`, `DomainError`, `InfrastructureError`, `Repository`, `framework` | No matches | PASS | `grep -nE '(class\|function\|interface\|SQL\|HTTP\|Result<\|DomainError\|InfrastructureError\|Repository\|framework)' ...` |
| Ubiquitous language | `docs/domain/ubiquitous-language.md`, `src/**` | `Order`, `OrderLine`, `OrderId`, `CustomerId`, `ProductId`, `Money`, `Quantity` in both | All 7 present in both | PASS | `grep -Rq "$term" docs/domain/ubiquitous-language.md src` |
