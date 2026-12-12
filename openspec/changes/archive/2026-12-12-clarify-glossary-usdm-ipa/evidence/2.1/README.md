# Evidence: Task 2.1

- Task: 2.1 [verify] Run `node bin/ai-ddd.js glossary --check --target .` and `npm test` to confirm Term ID parity, translation hash freshness, link integrity, and regression suite pass; record `README.md`, `check.sh`, and `result.txt` under `openspec/changes/clarify-glossary-usdm-ipa/evidence/2.1/`.
- Commit: b8e6f3c
- Files:
  - `docs/glossary.md`
  - `docs/glossary.ja.md`
- Result: PASS (`EXIT_CODE=0`; 41 English terms, 41 Japanese terms, translation SHA-256 verified, and full `npm test` regression suite including all 4 reference examples passed).
