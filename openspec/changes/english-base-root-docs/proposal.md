# Proposal

Issue: ISS-0011-CHORE

## Why

While `docs/concept.md`, `docs/glossary.md`, and `docs/roadmap.md` already use English base documents (`<name>.md`) with Japanese siblings (`<name>.ja.md`), the rest of the AI-DDD root repository documentation is inconsistent:

- Of the 11 main specs under `openspec/specs/*/spec.md`, 10 mix Japanese and English prose (only `change-evidence` is English-only), and none have `.ja.md` siblings.
- `docs/issue-rules.md` and all 21 `docs/issues/ISS-*.md` files contain Japanese prose under English filenames. Because `loadIssueFiles` in `src/roadmap.js` reads every `*.md` file in `docs/issues/`, placing `ISS-*.ja.md` siblings currently breaks `ai-ddd roadmap --check`.
- Root entry documents (`README.md`, `AGENTS.md`, `CLAUDE.md`) have no `.ja.md` siblings.
- Legacy `English master` / `英語マスター` wording still remains in `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.ja.md`, `openspec/specs/issue-roadmap/spec.md`, `openspec/specs/project-glossary/spec.md`, and several issue files.
- The root repository has no `ai-ddd.config.json` and no docs-only self-check profile in `ai-ddd verify` to mechanically detect missing, stale, or inconsistent translations.

Standardizing root documents onto the same `base` (`en`) + `supported` (`["ja"]`) convention introduced by `ISS-0013-CHORE` (`base-and-supported-locales`) keeps the root repository self-consistent ("dogfooding") and enables mechanical translation freshness checks.

## Decided Parameters (from ISS-0011-CHORE)

1. **Root document scope (`Option B`)**: Include `openspec/specs/**`, `docs/issue-rules.md`, `docs/issues/ISS-*.md`, `README.md`, `AGENTS.md`, and `CLAUDE.md` as English-base (`<name>.md`) documents with stamped `.ja.md` siblings.
2. **Existing `docs/issues/ISS-*.md` migration (`Option B`)**: Batch-convert all 21 existing `docs/issues/ISS-*.md` files to English base and add stamped `docs/issues/ISS-*.ja.md` siblings (no front-matter in derived siblings; `ai-ddd-translation` header on line 1).
3. **Translation reproducibility (`Option A`)**: Use `docs/glossary.md` / `docs/glossary.ja.md` as the reference terminology dictionary and enforce terminology consistency via mechanical check + human review.
4. **Root self-check method (`Option A`)**: Add root `ai-ddd.config.json` with `locale: { base: "en", supported: ["ja"] }` and a docs-only self-check profile in `ai-ddd verify` limited to docs/i18n/roadmap/glossary checks.

## What Changes

- **Derived issue file handling (`src/roadmap.js`)**: Update `loadIssueFiles` so derived locale sibling files (e.g., `ISS-0011-CHORE.ja.md`) are skipped when loading base issue records, while remaining subject to `ai-ddd-translation` freshness verification under the docs/i18n self-check.
- **Root self-check profile (`src/verifier.js`, `src/i18n.js`, `src/glossary.js`, `ai-ddd.config.json`)**:
  - Add optional `verification.profile: "docs"` support to `src/config.js` / `src/verifier.js` so `ai-ddd verify --target .` skips 4-layer DDD source checks on non-4-layer repositories and runs config validation, document translation completeness/freshness, glossary validation, and roadmap validation.
  - Extend `verifyTranslations` (via optional `verification.docs` include list or `docs` profile paths) to cover root markdown docs (`README.md`, `AGENTS.md`, `CLAUDE.md`), `docs/issue-rules.md`, `docs/concept.md`, `docs/glossary.md`, `docs/issues/ISS-*.md`, and `openspec/specs/*/spec.md` (excluding generated `docs/roadmap.md` / `docs/roadmap.ja.md`).
  - Add a glossary-term consistency check in `src/glossary.js` (checking that canonical terms from `docs/glossary.md` / `docs/glossary.ja.md` are used consistently in `.ja.md` siblings without forbidden legacy phrases such as `英語マスター` / `English master`).
- **Root repository documentation conversion (English base + stamped `.ja.md`)**:
  - Convert all 10 non-English-only `openspec/specs/*/spec.md` specs to English base and add stamped `spec.ja.md` siblings for all 11 specs (including `change-evidence`).
  - Convert `docs/issue-rules.md` to English base and add stamped `docs/issue-rules.ja.md`.
  - Batch-convert all 21 existing `docs/issues/ISS-*.md` files to English base (preserving YAML front-matter and exact IDs/dates/statuses/options) and add stamped `docs/issues/ISS-*.ja.md` siblings (no front-matter; `ai-ddd-translation` header at line 1).
  - Add stamped `README.ja.md`, `AGENTS.ja.md`, and `CLAUDE.ja.md` siblings for root English base docs.
  - Replace remaining legacy `English master` / `英語マスター` wording with "English base" / 「英語基調（基調文書）」 in `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.ja.md`, and converted specs/issues.
  - Re-stamp `docs/concept.ja.md` and `docs/glossary.ja.md` if their base files change.
- **Issue & CI tracking**:
  - Update `docs/issues/ISS-0011-CHORE.md` with decided parameters (`[x]`), `status: proposed` (and `change: english-base-root-docs`), and remove stale wording referring to `ISS-0013-CHORE` as uncompleted.
  - Regenerate `docs/roadmap.md` and `docs/roadmap.ja.md` via `ai-ddd roadmap --write --target .`.
  - Run `ai-ddd verify --target .` in pre-review sync / CI workflow so root doc translations stay fresh.

## Capabilities

### New Capabilities

*(none)*

### Modified Capabilities

- `localization`: Support a docs-only self-check profile (`verification.profile: "docs"` in `ai-ddd.config.json`) with configurable/root document roots (`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/issue-rules.md`, `docs/concept.md`, `docs/glossary.md`, `docs/issues/*.md`, `openspec/specs/*/spec.md`, excluding generated `docs/roadmap.md`).
- `issue-roadmap`: Exclude derived locale sibling files (`ISS-*.<locale>.md`) from `loadIssueFiles` base record parsing; document English base + stamped sibling rules for `docs/issues/ISS-*.md` and replace `English master` wording with "English base".
- `project-glossary`: Replace `English master` / `英語マスター` wording with "English base" / 「英語基調」 and add mechanical terminology/legacy-phrase consistency verification against `docs/glossary.md` / `docs/glossary.ja.md`.

## Impact

- **CLI & core modules**: `src/config.js`, `src/roadmap.js`, `src/i18n.js`, `src/glossary.js`, `src/verifier.js`
- **Root config & CI**: `ai-ddd.config.json` (new), `.github/workflows/pre-review-sync.yml` (if present — verified during implementation)
- **Root docs & siblings**: `README.ja.md`, `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `docs/issue-rules.md`, `docs/issue-rules.ja.md`, `docs/glossary.ja.md`, `docs/concept.ja.md` (re-stamp if needed), `docs/issues/ISS-*.md` (21 files) + `docs/issues/ISS-*.ja.md` (21 files), `openspec/specs/*/spec.md` (11 files) + `openspec/specs/*/spec.ja.md` (11 files)
- **Tests**: `tests/roadmap.test.mjs`, `tests/glossary.test.mjs`, `tests/governance.test.mjs` (or existing test files matching those domains)
- **Non-scope**: Changing `examples/{typescript,python,go,rust}/` code or `schemas/ddd-driven/` schema graph version (`version: 4`), changing the `<!-- ai-ddd-translation: source=... sha256=... locale=... -->` header syntax, or translating archived OpenSpec changes under `openspec/changes/archive/`.
