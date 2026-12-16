# Tasks

## 1. Refine English and Japanese glossaries

- [x] 1.1 Update `docs/glossary.md`: revise the mapping table (use `General Requirements Engineering (e.g., IPA, Reference)` column header, add non-equivalence note, separate `Specification` from `Scenario` by adding a `Scenario` row and removing `#### Scenario:` from `Specification`'s AI-DDD artifact cell, and clarify `USDM Request != OpenSpec Requirement`), and refine the `USDM`, `Issue`, `Requirement`, `Specification`, `Requirement Specification`, and `Scenario` definitions. Verify required `Term ID` entries exist with `grep`.
- [x] 1.2 Update `docs/glossary.ja.md` to match `docs/glossary.md` and update the `ai-ddd-translation` `sha256` header to match the updated `docs/glossary.md`. Verify `node bin/ai-ddd.js glossary --check --target .` succeeds.

## 2. Verification

- [ ] 2.1 [verify] Run `node bin/ai-ddd.js glossary --check --target .` and `npm test` (with `NO_PROXY=127.0.0.1,localhost` for loopback integration tests) and record `README.md`, `check.sh`, and `result.txt` under `openspec/changes/refine-glossary-usdm-boundaries/evidence/2.1/`.
- [ ] 2.2 [verify] Review `docs/glossary.md` and `docs/glossary.ja.md` against all 5 review points (`USDM Request != OpenSpec Requirement`, `USDM Specification != Scenario`, non-assertive IPA reference framing, USDM structural elements, and `Issue` scope including non-request issues) and record `README.md` and `review.md` under `openspec/changes/refine-glossary-usdm-boundaries/evidence/2.2/`.

## Workflow follow-up

- Archive the change after implementation and verification are complete (`openspec-archive-change`).
