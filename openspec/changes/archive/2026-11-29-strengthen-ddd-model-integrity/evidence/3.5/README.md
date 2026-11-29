# Evidence: task 3.5

- Task: 3.5 [verify] Align TypeScript domain documents, specifications, design, traceability, and archive; pass `ai-ddd verify`, `ai-ddd trace --check`, and all tests.
- Commit: d1827b0
- Files:
  - `examples/typescript/docs/domain/ubiquitous-language.md`
  - `examples/typescript/docs/domain/context-map.md`
  - `examples/typescript/openspec/changes/archive/2026-11-22-add-order-management/`
  - `examples/typescript/docs/traceability/matrix.md`
- Command: `./check.sh`
- Result: PASS (see `result.txt` and `review.md`)
- Viewpoints:
  - `ai-ddd verify` passes for the TypeScript example.
  - `ai-ddd trace --check` passes with 4 REQ, 9 SCN, and 79 cases.
  - The archive contains proposal, design, tasks, test-plan, specs, and Japanese translations.
  - The capability spec contains REQ/SCN IDs and no implementation leakage.
  - All seven ubiquitous-language terms appear in the UL and in source.
