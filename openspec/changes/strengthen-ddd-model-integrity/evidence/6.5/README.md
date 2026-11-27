# Evidence: task 6.5

- Task: 6.5 [verify] Align Rust domain documents, specifications, design, traceability, and archive; pass `ai-ddd verify`, `ai-ddd trace --check`, and all tests.
- Commit: 38ef82b
- Files:
  - `examples/rust/docs/domain/ubiquitous-language.md`
  - `examples/rust/docs/domain/context-map.md`
  - `examples/rust/openspec/changes/archive/2026-11-22-add-order-management/`
  - `examples/rust/docs/traceability/matrix.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt` and `review.md`)
- Viewpoints:
  - `ai-ddd verify` passes for the Rust example.
  - `ai-ddd trace --check` passes with 4 REQ, 9 SCN, and 80 cases.
  - The archive contains proposal, design, tasks, test-plan, specs, and Japanese translations.
  - The capability spec contains REQ/SCN IDs and no implementation leakage.
  - All seven ubiquitous-language terms appear in the UL and in source.
