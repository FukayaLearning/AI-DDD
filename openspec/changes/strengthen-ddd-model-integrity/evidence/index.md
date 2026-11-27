# Verification Evidence Index

- Change: `strengthen-ddd-model-integrity`
- Generated: 2026-11-28
- Scope: all `[verify]` tasks in `tasks.md`

| Task | Task commit | Checked files | Evidence | Result |
| :--- | :--- | :--- | :--- | :--- |
| 1.3 | `6b839cc` | `schemas/ddd-driven/schema.yaml`, five templates | `evidence/1.3/` | PASS |
| 2.3 | `4830064` | `tests/cli.test.mjs`, `tests/governance.test.mjs`, `tests/run-all.mjs`, `src/verifier.js`, `src/tracer.js` | `evidence/2.3/` | PASS |
| 3.5 | `d1827b0` | TypeScript `docs/domain/`, archive, traceability, source | `evidence/3.5/` | PASS |
| 4.5 | `4598ee9` | Python `docs/domain/`, archive, traceability, source | `evidence/4.5/` | PASS |
| 5.5 | `3c07223` | Go `docs/domain/`, archive, traceability, source | `evidence/5.5/` | PASS (static; `go test` SKIP: compiler absent) |
| 6.5 | `38ef82b` | Rust `docs/domain/`, archive, traceability, source | `evidence/6.5/` | PASS |
| 7.3 | `4cb1137` | `schemas/ddd-driven/`, four example schema copies, distributed skills | `evidence/7.3/` | PASS |
| 7.4 | `41320f3` | Platform tests, four examples, traceability, translations | `evidence/7.4/` | PASS |
| 8.1 | `e569b5e` | `schemas/ddd-driven/`, `skills/ddd-workflow/`, distributed copies, `openspec/config.yaml` | `evidence/8.1/` | PASS |
| 8.2 | `20dedd5` | `src/evidence.js`, `src/cli.js`, `tests/evidence.test.mjs`, `tests/run-all.mjs` | `evidence/8.2/` | PASS |
| 8.3 | `a9dc3a3` | `evidence/1.3/`, `evidence/2.3/`, `evidence/7.3/`, `evidence/7.4/` | `evidence/8.3/` | PASS |
| 8.4 | `c4f60f0` | `evidence/3.5/`, `evidence/4.5/`, `evidence/5.5/`, `evidence/6.5/` | `evidence/8.4/` | PASS |
| 8.5 | `c4f60f0` (verified_head; evidence is committed with task 8.5) | `evidence/index.md`, `evidence/8.5/` | `evidence/8.5/` | PASS |

## Notes

- Evidence for tasks 1.3, 2.3, 7.3, and 7.4 was backfilled in task 8.3; the original task commits are recorded above.
- Evidence for tasks 3.5, 4.5, 5.5, and 6.5 was backfilled in task 8.4; the original task commits are recorded above.
- The Go compiler is absent in this environment, so task 5.5 records `go test` as SKIP and claims only static governance and traceability success.
- `evidence/` is preserved unchanged when the change is archived.
