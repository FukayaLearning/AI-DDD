# Design

## Context

`ISS-0013-CHORE` (`base-and-supported-locales`, merged in PR #32) introduced `locale: { base, supported }` configuration in `ai-ddd.config.json`, BCP 47 validation via `Intl.getCanonicalLocales`, `verifyTranslations` against `base`, and `ai-ddd i18n stamp` for sibling `<name>.<locale>.md` files.

The root `AI-DDD` repository itself does not yet have an `ai-ddd.config.json`, and its CLI verification (`ai-ddd verify`) assumes a 4-layer DDD layout under `src/` (`domain/`, `application/`, `infrastructure/`, `presentation/`). Meanwhile, `src/roadmap.js`'s `loadIssueFiles` reads every `*.md` file in `docs/issues/`, which breaks when derived `ISS-*.ja.md` siblings are added.

## Goals / Non-Goals

**Goals:**
- Standardize root repository docs (`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/issue-rules.md`, `docs/issues/ISS-*.md`, `openspec/specs/*/spec.md`) onto English base (`en`) + stamped Japanese siblings (`ja`).
- Reuse `ai-ddd verify` via a lightweight docs-only profile (`verification.profile: "docs"`) instead of maintaining a separate root-only script.
- Allow `ISS-*.ja.md` siblings to coexist safely in `docs/issues/` without breaking `ai-ddd roadmap --check`.
- Enforce glossary-aligned terminology and reject legacy `English master` / `英語マスター` wording via mechanical checks.

**Non-Goals:**
- Translating archived changes under `openspec/changes/archive/`.
- Changing the `ai-ddd-translation` comment header syntax.
- Refactoring the AI-DDD CLI's own `src/` modules into a 4-layer DDD layout.
- Modifying `examples/{typescript,python,go,rust}/` or `schemas/ddd-driven/`.

## Decisions

### Decision 1: Docs-only verification profile in `ai-ddd.config.json`
Add optional `verification` config in `ai-ddd.config.json`:
```json
{
  "schemaVersion": 2,
  "context": {
    "name": "ai-ddd-platform",
    "code": "AID"
  },
  "locale": {
    "base": "en",
    "supported": ["ja"]
  },
  "verification": {
    "profile": "docs",
    "docs": [
      "README.md",
      "AGENTS.md",
      "CLAUDE.md",
      "docs/concept.md",
      "docs/glossary.md",
      "docs/issue-rules.md",
      "docs/issues",
      "openspec/specs"
    ]
  }
}
```
- **Why**: Reuses the exact same `ai-ddd verify` entry point and `verifyTranslations` / `verifyGlossary` / `checkRoadmap` modules without duplicating logic in a standalone script.
- When `verification.profile === "docs"`, `verifyProject` skips 4-layer source scanning, `drivers/` branchless checks, `c1-coverage.config.json`, `modelIntegrity`, `traceability`, and `test-spec` checks, and instead runs:
  1. Config validation (already performed by `loadProjectConfig`).
  2. `verifyTranslations(absTarget, localeConfig, warnings, { extraPaths })` — checking every configured root doc file and directory recursively (explicitly skipping generated `docs/roadmap.md` / `docs/roadmap.ja.md` and `openspec/changes/archive/`).
  3. `verifyGlossary(absTarget)` (when `docs/glossary.md` exists).
  4. `checkRoadmap(absTarget)` (when `docs/issues/` exists).
- When `verification.profile` is omitted (default `"ddd"`), `verifyProject` behaves identically to before for all generated projects and `examples/*`.

### Decision 2: Skipping derived locale siblings in `src/roadmap.js`
In `loadIssueFiles`, match derived sibling filenames with:
```js
const ISSUE_LOCALE_SIBLING_RE = /^(ISS|ISS2)-(\d{4,})-(CHORE|FEATURE|HOTFIX)\.([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*)\.md$/;
```
When an entry matches `ISSUE_LOCALE_SIBLING_RE`, `loadIssueFiles` skips it so it is not parsed as an issue record (no front-matter required). Base `ISS-<NNNN>-<TYPE>.md` validation remains unchanged (strict `id`, filename match, required front-matter fields). Derived siblings are still validated for translation header, locale match, source existence, and SHA-256 freshness by `verifyTranslations`.

### Decision 3: Derived `ISS-*.ja.md` structure
- Base file: `docs/issues/ISS-<NNNN>-<TYPE>.md` contains YAML front-matter (`id`, `status`, `category`, `agreed`, `change`, `source`, `title`, `title_ja`) and English body.
- Derived file: `docs/issues/ISS-<NNNN>-<TYPE>.ja.md` starts with:
  ```markdown
  <!-- ai-ddd-translation: source=ISS-<NNNN>-<TYPE>.md sha256=<64-hex> locale=ja -->
  ```
  followed by the Japanese body **without** YAML front-matter (so front-matter remains single-source-of-truth in the base file).

### Decision 4: Terminology consistency & legacy phrase check
In `src/glossary.js` (or invoked from `verifyGlossary` / docs-profile verification):
- Maintain a small list of forbidden legacy localization phrases (`英語マスター`, `English master`) — excluding historical quotes or the issue description documenting their removal if needed — or check explicitly in active docs (`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, `openspec/specs/**`).
- Note: Do **not** blindly fail on `docs/issues/ISS-0011-CHORE.md` itself if it quotes the legacy term in describing what was cleaned up; scope the check clearly or phrase `ISS-0011-CHORE` carefully (e.g., referencing the deprecated phrase without tripping the checker, or excluding `docs/issues/` from the literal phrase check while enforcing it on specs, glossary, README, AGENTS, CLAUDE, and `docs/issue-rules.md`).
- During translation, reference `docs/glossary.md` / `docs/glossary.ja.md` term pairs (`USDM`, `Request`, `Issue`, `Requirement Specification`, `Design`, etc.) so every `.ja.md` sibling uses consistent Japanese terms.

### Decision 5: `AGENTS.md` and `CLAUDE.md` parity
Per Parameter 1 (Option B), both `AGENTS.md` and `CLAUDE.md` get stamped `.ja.md` siblings (`AGENTS.ja.md`, `CLAUDE.ja.md`). Currently `AGENTS.md` and `CLAUDE.md` are identical (7,443 bytes each). Updating `English master` → `English base` in both keeps them identical, and stamping both `AGENTS.ja.md` and `CLAUDE.ja.md` ensures full parity under `ai-ddd verify --target .`.

## Risks / Trade-offs

- **Large translation diff (21 issues + 10 specs + 4 root docs)**: Translating all 21 issues in a single change produces a large diff (explicitly chosen by the user in Parameter 2, Option B). Mitigate by batching tasks cleanly (1 task = 1 commit): specs in logical groups, issues in logical groups, root docs together, keeping each commit readable and easy to review.
- **Preserving exact normative meaning in specs and issue decisions**: Automated translation must preserve all RFC 2119 keywords (`MUST`, `SHALL`, `SHOULD`, `MAY`, `MUST NOT`), IDs (`ISS-*`, `REQ-*`, `SCN-*`, `UT-*`, `IT-*`), dates, URLs, checkboxes (`[x]` / `[ ]`), CLI flags, and code spans verbatim.
- **Self-referential stamp on `ISS-0011-CHORE.ja.md`**: Updating `docs/issues/ISS-0011-CHORE.md` (status, checkboxes, `change`) changes its SHA-256, so `ISS-0011-CHORE.ja.md` must be stamped after the final edit to `ISS-0011-CHORE.md` (and re-stamped when transitioning `proposed` -> `review` -> `done`).
- **Existing tests**: Keep all existing `verifyProject` tests passing when `verification.profile` is absent.
