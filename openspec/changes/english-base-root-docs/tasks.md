# Tasks

## 1. Issue & Tooling Baseline

- [x] 1.1 Update `docs/issues/ISS-0011-CHORE.md` to record all 4 decided parameters (`[x]`), set `status: proposed` and `change: english-base-root-docs`, clean up the stale note treating `ISS-0013-CHORE` as pending, and regenerate `docs/roadmap.md` / `docs/roadmap.ja.md` via `ai-ddd roadmap --write --target .`.
- [x] 1.2 Update `src/roadmap.js` (`loadIssueFiles`) to skip derived locale sibling files (`ISS-*.<locale>.md` / `ISS2-*.<locale>.md`) and add unit tests in `tests/roadmap.test.mjs` covering sibling skipping and valid base validation.
- [x] 1.3 Add `verification.profile: "docs"` and `verification.docs` parsing to `src/config.js`, extend `verifyTranslations` in `src/i18n.js` to accept extra doc paths (excluding generated `docs/roadmap*.md`), and update `verifyProject` in `src/verifier.js` to run config, translations, glossary, and roadmap checks under the docs profile; add unit tests.
- [ ] 1.4 Add deprecated localization phrase detection (`英語マスター` / `English master`) in active platform docs (`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, `openspec/specs/**`) in `src/glossary.js` and add unit tests.
- [ ] 1.5 Add root `ai-ddd.config.json` with `locale: { base: "en", supported: ["ja"] }` and `verification: { profile: "docs", docs: [...] }`, and integrate `node bin/ai-ddd.js verify --target .` into the pre-review sync workflow (`.github/workflows/pre-review-sync.yml`).

## 2. Convert Root Entry & Rules Documents

- [ ] 2.1 Replace deprecated `English master` / `英語マスター` wording in `README.md`, `AGENTS.md`, `CLAUDE.md`, and `docs/glossary.ja.md` (re-stamping `docs/glossary.ja.md`).
- [ ] 2.2 Create and stamp `README.ja.md`, `AGENTS.ja.md`, and `CLAUDE.ja.md` aligned with `docs/glossary.md` / `docs/glossary.ja.md`.
- [ ] 2.3 Convert `docs/issue-rules.md` to English base and create stamped `docs/issue-rules.ja.md`.

## 3. Convert Main OpenSpec Specifications (11 Specs)

- [ ] 3.1 Convert `openspec/specs/{change-evidence,pre-review-sync,issue-roadmap,project-glossary}/spec.md` to English base and create stamped `spec.ja.md` siblings.
- [ ] 3.2 Convert `openspec/specs/{localization,source-structure,traceability,test-specification}/spec.md` to English base and create stamped `spec.ja.md` siblings.
- [ ] 3.3 Convert `openspec/specs/{cli-installer,ddd-schema,reference-examples}/spec.md` to English base and create stamped `spec.ja.md` siblings.

## 4. Batch-Convert Existing `docs/issues/ISS-*.md` (21 Files)

- [ ] 4.1 Convert `ISS-0005` through `ISS-0012` (`ISS-0005-CHORE`, `ISS-0006-CHORE`, `ISS-0007-CHORE`, `ISS-0008-CHORE`, `ISS-0009-FEATURE`, `ISS-0010-FEATURE`, `ISS-0011-CHORE`, `ISS-0012-CHORE`) to English base (preserving front-matter, IDs, dates, options, and checkboxes) and create stamped `.ja.md` siblings (no front-matter).
- [ ] 4.2 Convert `ISS-0013` through `ISS-0020` (`ISS-0013-CHORE`, `ISS-0015-FEATURE`, `ISS-0017-HOTFIX`, `ISS-0018-FEATURE`, `ISS-0019-FEATURE`, `ISS-0020-FEATURE`) to English base and create stamped `.ja.md` siblings.
- [ ] 4.3 Convert `ISS-0021` through `ISS-0030` (`ISS-0021-FEATURE`, `ISS-0022-FEATURE`, `ISS-0023-CHORE`, `ISS-0024-CHORE`, `ISS-0025-FEATURE`, `ISS-0027-CHORE`, `ISS-0030-CHORE`) to English base and create stamped `.ja.md` siblings.

## 5. Verification & Evidence

- [ ] 5.1 [verify] Run `node bin/ai-ddd.js verify --target .`, `node bin/ai-ddd.js glossary --check --target .`, `node bin/ai-ddd.js roadmap --check --target .`, `npm test`, and `npm run verify:examples`, and record deterministic evidence under `openspec/changes/english-base-root-docs/evidence/5.1/`.
