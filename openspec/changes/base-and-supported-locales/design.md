# Design

## Context

See `proposal.md` (Why) for motivation. Currently, localization assumes a single fixed base language (`en`) and at most one derived locale across the platform:

- `src/config.js` builds and loads `locale: { master: "en", user: "<bcp47>" }`.
- `src/cli.js` accepts only `--locale <bcp47>`, defaults silently to `en`, and does not prompt for language settings in interactive mode.
- `src/i18n.js` and `src/verifier.js` require `en` as the UI catalog reference, check only a single `userLocale` for missing translations, and do not reject redundant derived files matching the base locale.
- `src/installer.js`, `src/skeletons/common_docs.js`, and `src/skeletons/{typescript,python,go,rust}.js` emit `en` base docs/catalogs, optionally emit one derived locale, and default the generated Web UI (`main.*`) to the derived locale rather than the base locale.
- `schemas/ddd-driven/`, `skills/ddd-workflow/SKILL.md`, `README.md`, and `examples/{typescript,python,go,rust}/` mirror those `master` / single-locale assumptions.

## Goals / Non-Goals

**Goals:**
- Represent project localization uniformly as `{ base: "<bcp47>", supported: ["<bcp47>", ...] }` (required base language + 0..N unique supported languages excluding `base`).
- Preserve backward compatibility for `--locale <bcp47>` on the CLI and legacy `locale: { master, user }` in existing `ai-ddd.config.json` files.
- Support arbitrary valid BCP 47 tags (including hyphenated tags such as `pt-BR` and `zh-Hant`) across docs, verification, and generated 4-language skeletons.
- Default rendered Web UI in generated skeletons and reference examples to `base`, with runtime switching to any configured supported locale via `APP_LOCALE`.
- Replace confusing `master` / マスター localization prose with `base` / 基調 while keeping `<!-- ai-ddd-translation: ... -->` syntax unchanged.

**Non-Goals:**
- Translating root AI-DDD repository documentation or adding root self-check profiles (tracked in `ISS-0011-CHORE`).
- Changing the `<!-- ai-ddd-translation: source=<name> sha256=<hash> locale=<locale> -->` comment header format.
- Bumping `ddd-driven` schema `version` (remains `version: 4` because the 5-stage artifact graph is unchanged).
- Introducing a new CLI flag for Web UI default display locale (the Web UI always defaults to `base`).

## Decisions

### 1. Configuration shape and normalization (`src/config.js`)

- Add `parseSupportedLocales(input, baseLocale)`:
  - Accepts a CSV string or array of strings, trims entries, drops empty entries, canonicalizes each tag via `normalizeLocale`, deduplicates case-insensitively while preserving order.
  - Rejects any invalid BCP 47 tag and rejects any tag matching canonical `baseLocale` (case-insensitive) with a clear error message. Rejects an explicitly empty `--base-locale` / `--locale` value instead of silently defaulting to `en` (only an omitted flag defaults).
- Add `normalizeLocaleConfig({ baseLocale, supportedLocales, legacyLocale })`:
  - Rejects specifying `legacyLocale` alongside `baseLocale` or `supportedLocales`.
  - When `legacyLocale` is given, maps it to `{ base: "en", supported: canonical === "en" ? [] : [canonical] }`.
  - Otherwise defaults `base` to `"en"` (via `normalizeLocale`) and parses `supported` via `parseSupportedLocales`.
- `buildProjectConfig` writes:
  ```json
  "locale": {
    "base": "<canonical-bcp47>",
    "supported": ["<canonical-bcp47>", "..."]
  }
  ```
- `loadProjectConfig` reads both `{ base, supported }` and legacy `{ master, user }`:
  - If `raw.locale?.base` is present, normalize `base` and `supported` (default `[]`).
  - Otherwise fall back to `master = raw.locale?.master || "en"` and `user = raw.locale?.user || master`, mapping to `{ base: master, supported: user !== master ? [user] : [] }`.
  - **Alternative rejected**: Breaking legacy `{ master, user }` configs on read. Rejected because existing generated projects and pre-migration examples would fail `ai-ddd verify`.

### 2. CLI flags and interactive prompts (`src/cli.js`)

- Add `--base-locale <bcp47>` and `--supported-locales <csv>` (empty string allowed for `--supported-locales ""` -> `[]`).
- Keep `--locale <bcp47>` as a backward-compatible alias; reject combining `--locale` with `--base-locale` or `--supported-locales` before writing any files.
- In interactive TTY mode (when `--yes` is not passed):
  - If neither `--base-locale` nor `--locale` is passed, prompt: `Base locale (BCP 47, required) (en): ` and validate immediately (re-prompt or fail cleanly).
  - If neither `--supported-locales` nor `--locale` is passed, prompt: `Supported locales (optional, comma-separated, e.g. ja,fr) (none): ` and validate against `baseLocale`.
- In non-interactive mode (`--yes`), omitting `--base-locale` and `--locale` yields `{ base: "en", supported: [] }`.
- Update `printHelp()` wording from `master` to `base` / `supported`.
- **Alternative rejected**: Requiring `--base-locale` explicitly even under `--yes`. Rejected because it breaks existing CI/test invocations using `--yes`.

### 3. Translation and UI catalog verification (`src/i18n.js`, `src/verifier.js`)

- Update `verifyTranslations(absTarget, localeConfig)` to accept `{ base = "en", supported = [] }` (accepting a legacy string only if needed? No — update internal callers and `tests/governance.test.mjs` directly to keep the API unambiguous and clean).
  - For every derived translation file found (sibling `<name>.<loc>.md` in `docs/domain`, `docs/testing`, `openspec/specs`, or `openspec/changes/<change>/i18n/<loc>/...`):
    - Verify `ai-ddd-translation` header presence, path-vs-header locale match, base-file existence, and SHA-256 freshness against the base document.
    - **New check**: If `expectedLocale.toLowerCase() === base.toLowerCase()`, emit `[Redundant Base Translation] <rel>: derived translation locale '${expectedLocale}' matches base locale '${base}'`.
  - For every `loc` in `supported`, assert every persistent base document has `<name>.<loc>.md` and every active change base document has `i18n/<loc>/<relFromChange>`.
- Update `verifyUiCatalogs(absTarget, localeConfig)` to accept `{ base = "en", supported = [] }`:
  - Require `<base>.<ext>` in every detected `presentation/i18n/` catalog directory (error: `[Missing UI Catalog] <dir>: base '<base>' catalog is required`).
  - Require `<loc>.<ext>` for every `loc` in `supported`.
  - Compare key sets of every non-`base` catalog file in the directory against `<base>` (not hardcoded `en`).
- Update `resolveMasterForTranslation` callers / diagnostics (export `resolveBaseForTranslation` or keep alias for internal clarity) and use `base` terminology in error messages (`[Orphan Translation] ...: base '${header.source}' does not exist`, `[Stale Translation] ...: base '${header.source}' changed ...`). Keep the `ai-ddd-translation` header format intact.
- Update `src/verifier.js` line 557 to pass `loadedCfg.config?.locale ?? { base: "en", supported: [] }`.

### 4. Installer, common docs, and 4-language skeletons

- `src/installer.js`:
  - `initProject` accepts `{ baseLocale, supportedLocales, locale }` (passing through `normalizeLocaleConfig` / `buildProjectConfig`).
  - `buildOpenSpecConfig` and `buildAgentsMd` emit:
    - When `supported.length === 0`: `Localization: Base=${base}, Supported=none (author all artifacts and Web UI in ${base})`
    - When `supported.length > 0`: `Localization: Base=${base}, Supported=${supported.join(",")} (author ${base} base documents first; place change translations under i18n/<locale>/ and sibling <basename>.<locale>.md for persistent docs; Web UI defaults to ${base} and supports ${supported.join(", ")})`
- `src/skeletons/common_docs.js`:
  - Accepts `{ projectName, contextName, contextCode, baseLocale = "en", supportedLocales = [] }`.
  - Builds each base document using localized text for `en`, `ja` (translated skeleton headings/labels), or `en` template with `[<base>]` prefix for other BCP 47 tags, and preserves all `REQ`/`SCN`/`UT`/`IT` IDs and English code identifiers verbatim.
  - For each `loc` in `supportedLocales`, emits `<basename>.<loc>.md` stamped with the SHA-256 of the generated base document.
- `src/skeletons/{typescript,python,go,rust}.js`:
  - Accept `{ baseLocale = "en", supportedLocales = [] }`.
  - Helper `toSafeIdent(locale)`: converts BCP 47 tags to safe identifiers (e.g., `pt-BR` -> `pt_BR`, `zh-Hant` -> `zh_Hant`) so hyphenated tags compile in TypeScript, Python, Go, and Rust.
  - Emit `<baseLocale>.<ext>` and one `<loc>.<ext>` per supported locale under `presentation/i18n/` (`en` / `ja` get natural wording; other tags get `[<loc>] ...` placeholders with identical keys).
  - Language-specific wiring in `main` (always defaulting to `baseLocale`, switching via `APP_LOCALE` to any configured supported locale, falling back to `baseLocale`):
    - **TypeScript**: Export `HealthMessages` interface and base catalog from `./presentation/i18n/<base>.ts` (keeping `enMessages` alias when `base === "en"` if tests expect it, or importing base via `baseMessages`); export `messages_<safe>` from each `<loc>.ts`; build `const catalogs: Record<string, HealthMessages> = { ... }` in `src/main.ts` and select `catalogs[process.env.APP_LOCALE ?? base] ?? baseMessages`.
    - **Python**: `src/presentation/i18n/<loc>.py` defines `MESSAGES`; `src/main.py` loads `<base>.py` and any supported `<loc>.py` via `importlib.util.spec_from_file_location` (handles hyphenated filenames safely without illegal module identifiers).
    - **Go**: `internal/presentation/i18n/<loc>.go` defines `Messages_<Safe>` (with `EnMessages` kept when `base === "en"` or exported `BaseMessages` alias); `cmd/server/main.go` looks up `os.Getenv("APP_LOCALE")` in a `map[string]i18n.HealthMessages` defaulting to `base`.
    - **Rust**: `src/presentation/i18n/mod.rs` declares `#[path = "<loc>.rs"] pub mod <safe>;` for `base` and every supported locale (re-exporting `MESSAGES` in each module); `src/main.rs` matches `app_locale.as_str()` over every supported locale falling back to base.
  - Keep `presentation/controllers/` and `presentation/views/` defaulting to `base` and update generated browser/unit tests in all 4 skeletons so they assert `base` default and every supported locale while keeping 100% Presentation C1 coverage.

### 5. Schema, skill, README, and 4 reference examples sync

- Update `schemas/ddd-driven/schema.yaml`, `schemas/ddd-driven/templates/design.md`, `schemas/ddd-driven/templates/tasks.md`, and `skills/ddd-workflow/SKILL.md` to reference `locale.base` / `locale.supported`, `Base` / 基調 terminology, and default UI rendering in `locale.base`.
- Update `README.md` to document `--base-locale`, `--supported-locales`, legacy `--locale`, `locale: { base, supported }`, and `base` terminology (noting that `docs/roadmap.md` and `docs/glossary.md` phrasing cleanup belongs to `ISS-0011-CHORE` unless directly describing CLI flags).
- Synchronize all 4 reference examples (`examples/{typescript,python,go,rust}/`):
  - Copy updated `schemas/ddd-driven/*` and `skills/ddd-workflow/SKILL.md` into every tool directory so `scripts/check-drift.mjs` reports zero drift.
  - Update `ai-ddd.config.json` to `locale: { base: "en", supported: ["ja"] }`.
  - Update `openspec/config.yaml` Localization line (keeping all `rules.*` scalars quoted) and `AGENTS.md` Localization bullet.
  - Update `src/main.{ts,py,rs}` and `cmd/server/main.go` to default to `enMessages` / `EN_MESSAGES` / `i18n.EnMessages` and switch to `ja` when `APP_LOCALE=ja`.
  - Update `IT-ORD-010` in each example's `scripts/test-integration.sh` to assert default `<html lang="en">` + English label (`Place Order`) and `APP_LOCALE=ja` -> `<html lang="ja">` + Japanese label (`注文作成`).
  - Update `docs/testing/integration/order-management.md` and `order-management.ja.md` in each example to match `IT-ORD-010` and re-stamp `.ja.md` via `ai-ddd i18n stamp`.

## Risks / Trade-offs

- **Hyphenated BCP 47 identifiers (e.g., `pt-BR`, `zh-Hant`)** → Mitigated by dedicated `toSafeIdent` / `importlib.util.spec_from_file_location` / `#[path = "..."]` handling and explicit multi-locale test cases in `tests/cli.test.mjs`.
- **Example default UI change (`ja` -> `en`)** → Explicitly marked as **BREAKING** in `proposal.md`; all four examples' `main.*`, `IT-ORD-010` scripts, and integration test docs (plus `.ja.md` hashes) are updated together in one group and verified with each example's `scripts/run-all.sh`.
- **Presentation C1 100% coverage in generated skeletons** → Only `main.*` handles `APP_LOCALE` selection (`main` is excluded from unit C1 coverage); controllers/views take the active `HealthMessages` object via DI, keeping branch counts unchanged.
- **Distributed copy drift across 4 examples × 4 AI tools** → Mitigated by copying from root `schemas/ddd-driven/` and `skills/ddd-workflow/SKILL.md` and verifying with `npm run verify:examples`.
- **Legacy projects using `--locale` or `{ master, user }`** → Mitigated by alias/conversion logic covered by unit and CLI regression tests.

## Migration Plan

1. Implement config, CLI, verifier/i18n, installer, and 4 skeletons behind backward-compatible `--locale` and `{ master, user }` readers.
2. Update `schemas/ddd-driven/`, `skills/ddd-workflow/SKILL.md`, and `README.md`.
3. Migrate the 4 reference examples (`examples/*`) to `locale: { base: "en", supported: ["ja"] }` and default `en` UI, re-stamping updated `.ja.md` docs.
4. Existing downstream projects continue passing `ai-ddd verify` immediately via legacy config conversion and can migrate `ai-ddd.config.json` to `{ base, supported }` and run `ai-ddd install-schema --target .` at their convenience.
