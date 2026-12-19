# Tasks

## 1. Config, CLI, and Verification Core

- [x] 1.1 Implement `parseSupportedLocales`, `normalizeLocaleConfig`, `locale: { base, supported }` output, and legacy `{ master, user }` read conversion in `src/config.js`, and verify unit assertions cover default `en`, multiple supported locales, deduplication, invalid BCP 47 tags, base collisions, and legacy conversion
- [x] 1.2 Add `--base-locale` and `--supported-locales` flags, interactive base/supported prompts, backward-compatible `--locale` alias, conflict rejection, and updated `base`/`supported` help text in `src/cli.js`, ensuring invalid or conflicting flags exit 1 without creating files
- [x] 1.3 Update `src/i18n.js` and `src/verifier.js` to accept `{ base, supported }`, require `<base>` UI catalogs and all `supported` docs/catalogs, reject `[Redundant Base Translation]` files matching `base`, and use `base` wording in diagnostics while keeping the `ai-ddd-translation` header format unchanged
- [x] 1.4 [verify] Update `tests/governance.test.mjs` for `{ base, supported }`, non-English base, multi-supported missing translation, redundant base translation, legacy `{ master, user }` config loading, and base UI catalog checks; run `node tests/governance.test.mjs` and record evidence in `openspec/changes/base-and-supported-locales/evidence/1.4/` (`README.md`, `check.sh`, `result.txt`)

## 2. Installer, Common Docs, and 4-Language Skeletons

- [x] 2.1 Update `src/installer.js` (`initProject`, `buildOpenSpecConfig`, `buildAgentsMd`) and `src/skeletons/common_docs.js` to emit `Base=`/`Supported=` guidance, generate base `.md` docs in `baseLocale` (`en`, `ja`, or `[<base>]` scaffold), and stamp sibling `<basename>.<loc>.md` docs for every locale in `supportedLocales`
- [x] 2.2 Update `src/skeletons/typescript.js` and `src/skeletons/python.js` to emit `<base>.<ext>` plus every `<loc>.<ext>` catalog (safe for hyphenated BCP 47 tags), default Web UI rendering to `base`, allow `APP_LOCALE` switching to any supported locale, and update generated browser/unit tests
- [x] 2.3 Update `src/skeletons/go.js` and `src/skeletons/rust.js` to emit `<base>.<ext>` plus every `<loc>.<ext>` catalog (safe for hyphenated BCP 47 tags), default Web UI rendering to `base`, allow `APP_LOCALE` switching to any supported locale, and update generated browser/unit tests
- [x] 2.4 [verify] Update `tests/cli.test.mjs` to cover `--base-locale en --supported-locales ja,fr` (and a hyphenated BCP 47 tag such as `pt-BR`), non-English base (`--base-locale ja --supported-locales en`), legacy `--locale ja`, flag-conflict rejection, and invalid/colliding locale rejection without writing files; run `node tests/cli.test.mjs` and record evidence in `openspec/changes/base-and-supported-locales/evidence/2.4/` (`README.md`, `check.sh`, `result.txt`)

## 3. Schema, Skill, and Documentation

- [x] 3.1 Update `schemas/ddd-driven/schema.yaml`, `schemas/ddd-driven/templates/design.md`, `schemas/ddd-driven/templates/tasks.md`, and `skills/ddd-workflow/SKILL.md` to reference `locale.base` / `locale.supported`, use `base` / 基調 terminology, and document default Web UI rendering in `locale.base`
- [x] 3.2 Update `README.md` to document `--base-locale`, `--supported-locales`, backward-compatible `--locale`, `locale: { base, supported }`, and `base` terminology (leaving root docs translation to `ISS-0011-CHORE`)
- [x] 3.3 [verify] Validate schema via `openspec schema validate ddd-driven` and perform a wording audit ensuring no stale `master` / マスター localization prose remains in `schemas/ddd-driven/`, `skills/ddd-workflow/SKILL.md`, `src/`, or `README.md` (excluding legacy config read fallback and git branch refs); record evidence in `openspec/changes/base-and-supported-locales/evidence/3.3/` (`README.md`, `check.sh`, `result.txt`, `review.md`)

## 4. Reference Examples Synchronization

- [x] 4.1 Synchronize `examples/typescript/` with updated root `schemas/ddd-driven/` and `skills/ddd-workflow/SKILL.md`, update `ai-ddd.config.json` (`{ base: "en", supported: ["ja"] }`), `openspec/config.yaml`, `AGENTS.md`, `src/main.ts` (default `en`, `APP_LOCALE=ja`), `IT-ORD-010` in `scripts/test-integration.sh`, and `docs/testing/integration/order-management{,.ja}.md` (re-stamped)
- [x] 4.2 Synchronize `examples/python/` with updated root schema/skill, `ai-ddd.config.json`, `openspec/config.yaml`, `AGENTS.md`, `src/main.py` (default `en`, `APP_LOCALE=ja`), `IT-ORD-010` in `scripts/test-integration.sh`, and `docs/testing/integration/order-management{,.ja}.md` (re-stamped)
- [x] 4.3 Synchronize `examples/go/` with updated root schema/skill, `ai-ddd.config.json`, `openspec/config.yaml`, `AGENTS.md`, `cmd/server/main.go` (default `en`, `APP_LOCALE=ja`), `IT-ORD-010` in `scripts/test-integration.sh`, and `docs/testing/integration/order-management{,.ja}.md` (re-stamped)
- [x] 4.4 Synchronize `examples/rust/` with updated root schema/skill, `ai-ddd.config.json`, `openspec/config.yaml`, `AGENTS.md`, `src/main.rs` (default `en`, `APP_LOCALE=ja`), `IT-ORD-010` in `scripts/test-integration.sh`, and `docs/testing/integration/order-management{,.ja}.md` (re-stamped)
- [x] 4.5 [verify] Run `npm run verify:examples` and each example's `scripts/run-all.sh` (confirming `en` default, `APP_LOCALE=ja` switch, C1 100%, traceability, and zero drift); record evidence in `openspec/changes/base-and-supported-locales/evidence/4.5/` (`README.md`, `check.sh`, `result.txt`)

## 5. Final Integration Verification and Review

- [x] 5.1 [verify] Run `npm test`, `npm run verify:examples`, `node bin/ai-ddd.js roadmap --check --target . --base origin/master`, `node bin/ai-ddd.js glossary --check --target .`, `openspec validate base-and-supported-locales --strict`, and `node bin/ai-ddd.js evidence --check --change base-and-supported-locales`; record evidence in `openspec/changes/base-and-supported-locales/evidence/5.1/` (`README.md`, `check.sh`, `result.txt`)
- [x] 5.2 [verify] Conduct a zero-context independent review of the complete diff against `proposal.md`, the 4 delta specs, `design.md`, and `ISS-0013-CHORE` parameters (1A/2A/3A/4B), and record findings in `openspec/changes/base-and-supported-locales/evidence/5.2/` (`README.md`, `review.md`)

## Workflow follow-up

- Archive `base-and-supported-locales` via `openspec-archive-change` (syncing delta specs into `openspec/specs/` while preserving `evidence/`) after all tasks pass.
- Update `docs/issues/ISS-0013-CHORE.md` to `status: done`, regenerate `docs/roadmap.md` / `docs/roadmap.ja.md`, open the PR to `master`, and close GitHub Issue #13 after merge.

## 6. Review Follow-up: Reject Empty Base Locale

- [ ] 6.1 Reject an explicitly empty `--base-locale` / `--locale` value in `src/config.js` and `src/cli.js` (exit 1 without writing files) instead of defaulting to `en`; only an omitted flag defaults
- [ ] 6.2 [verify] Add `tests/cli.test.mjs` coverage for `--base-locale ""` and `--locale ""` rejection, re-run `node tests/cli.test.mjs`, and record evidence in `openspec/changes/base-and-supported-locales/evidence/6.2/`
