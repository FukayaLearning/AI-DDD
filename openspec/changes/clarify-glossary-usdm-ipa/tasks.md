# Tasks

## 1. Update English and Japanese glossaries

- [x] 1.1 Update `docs/glossary.md`: add the IPA / USDM / AI-DDD layer mapping table (with `Layer` as the first column header, not `Term ID`) at the start of `## Platform Meta Terms`, revise `USDM`, `Request`, `Issue`, `Requirement`, `Requirement Specification`, `Scenario`, and `Design`, and add `Specification`. Verify with `grep` that all required `Term ID` entries (`USDM`, `Request`, `Issue`, `Requirement Specification`, `Design`) and `Specification` exist.
- [x] 1.2 Update `docs/glossary.ja.md` to match `docs/glossary.md` (add the layer mapping table with `層` as the first column header, revise the corresponding terms, add `Specification`), and update the `ai-ddd-translation` `sha256` header to match the updated `docs/glossary.md`. Verify `node bin/ai-ddd.js glossary --check --target .` succeeds.

## 2. Verification

- [ ] 2.1 [verify] Run `node bin/ai-ddd.js glossary --check --target .` and `npm test` to confirm Term ID parity, translation hash freshness, link integrity, and regression suite pass; record `README.md`, `check.sh`, and `result.txt` under `openspec/changes/clarify-glossary-usdm-ipa/evidence/2.1/`.
- [ ] 2.2 [verify] Review `docs/glossary.md` and `docs/glossary.ja.md` for semantic clarity (IPA 3-layer vs USDM 2-layer separation, non-circular definitions of `Request`/`Requirement`/`Specification`/`Requirement Specification`/`Scenario`/`Design`, and separation of USDM from OpenSpec notation); record `README.md` and `review.md` under `openspec/changes/clarify-glossary-usdm-ipa/evidence/2.2/`.

## Workflow follow-up

- Archive the change after implementation and verification are complete (`openspec-archive-change`).
