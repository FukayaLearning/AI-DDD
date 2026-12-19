# Proposal

Issue: ISS-0013-CHORE

## Why

Current `ai-ddd init` and the `localization` capability hardcode `en` as `master`, accept only a single optional user locale (`--locale`), do not prompt for languages interactively, and default the Web UI to the derived locale rather than the base language. In addition, the `master` / マスター terminology is confusing for users and inconsistent with the intended mental model of a required base language (`base` / 基調言語) and optional supported languages (`supported` / サポート言語). Projects initialized with `ai-ddd` need to configure a required base language and zero or more supported languages and reflect that configuration consistently across documentation, verification, and Web UI rendering.

## What Changes

- **CLI flags and interactive prompts (`ai-ddd init`)**: Add `--base-locale <bcp47>` (required base language; interactive prompt required with default `en`, non-interactive `--yes` default `en`) and `--supported-locales <csv>` (optional, zero or more comma-separated BCP 47 tags, deduplicated). Keep `--locale <bcp47>` as a backward-compatible alias (`base = "en"`, `supported = locale === "en" ? [] : [locale]`). Interactive Base/Supported prompts validate immediately and re-prompt on invalid BCP 47 tags, malformed CSV, or base collisions. Reject explicitly empty `--base-locale` / `--locale` values, invalid BCP 47 tags, duplicate/base-colliding supported locales, or combining `--locale` with `--base-locale` / `--supported-locales` with exit code 1 before writing any files.
- **Project configuration schema (`ai-ddd.config.json`)**: Record `locale: { base: "<bcp47>", supported: ["<bcp47>", ...] }` as the canonical format. Keep `loadProjectConfig` backward-compatible with legacy `{ master, user }` configs by converting `master -> base` and `user !== master ? [user] : [] -> supported`.
- **Translation and UI catalog verification (`src/i18n.js`, `src/verifier.js`)**: Verify derived documents (`<basename>.<locale>.md` and `openspec/changes/<change>/i18n/<locale>/...`) and UI message catalogs against the configured `base` locale (instead of hardcoded `en`) for every locale in `supported`. Reject redundant derived files whose locale equals `base`. Track base catalog SHA-256 hashes for Web UI derived catalogs in `presentation/i18n/translations.lock.json` (verified by `ai-ddd verify` and updated by `ai-ddd i18n stamp <catalog>`). Emit a non-blocking `[Unsupported Translation Locale]` warning for derived files or catalogs whose locale is outside `locale.supported`. Preserve the existing `<!-- ai-ddd-translation: source=... sha256=... locale=... -->` header format.
- **Generators and 4-language skeletons (`src/installer.js`, `src/skeletons/common_docs.js`, `src/skeletons/{typescript,python,go,rust}.js`)**:
  - Unify locale resolution in `src/installer.js` via a single helper across `initProject`, `buildOpenSpecConfig`, and `buildAgentsMd`.
  - Generate base-language documents (`<name>.md`) in `base` (`en` / `ja` natural text or `[<base>]` scaffold for other BCP 47 tags) and stamped derived documents for every locale in `supported`.
  - Generate `<base>.<ext>` plus one `<locale>.<ext>` UI message catalog per supported locale (safe identifiers/imports for hyphenated BCP 47 tags such as `pt-BR` or `zh-Hant`), and pre-stamp `presentation/i18n/translations.lock.json` when `supported` is non-empty.
  - Default the rendered Web UI locale to `base` in all generated skeletons and allow runtime switching to any configured supported locale via `APP_LOCALE`.
- **Schema, skill, README, and reference examples sync**: Update `schemas/ddd-driven/`, `skills/ddd-workflow/SKILL.md`, `README.md`, and all four `examples/{typescript,python,go,rust}/` (including distributed schema/skill copies, `ai-ddd.config.json`, `openspec/config.yaml`, `AGENTS.md`, `presentation/i18n/translations.lock.json`, `main.*`, `IT-ORD-010`, and stamped integration test docs).
  - **BREAKING (example default display behavior)**: Reference examples under `examples/*` configure `locale: { base: "en", supported: ["ja"] }`, so their Web UI renders in base locale `en` by default and switches to `ja` via `APP_LOCALE=ja` (previously defaulted to `ja` with `APP_LOCALE=en`).
- **Terminology cleanup**: Replace confusing `master` / マスター localization wording with `base` / 基調 across specs, schema, skill, CLI help/diagnostics, generated `openspec/config.yaml` / `AGENTS.md`, `README.md`, and examples.

## Capabilities

### New Capabilities

*(none)*

### Modified Capabilities

- `localization`: Support arbitrary valid BCP 47 `base` locale and zero or more `supported` locales; replace `master` terminology with `base` / 基調; detect missing/stale/redundant translations against `base`; require Web UI catalogs for `base` and all `supported` locales with `base` as the default rendered locale; track Web UI catalog hashes in `presentation/i18n/translations.lock.json` (updated via `ai-ddd i18n stamp`) and emit non-blocking `[Unsupported Translation Locale]` warnings.
- `cli-installer`: Add `--base-locale` and `--supported-locales` flags and interactive language prompts to `ai-ddd init`; preserve `--locale` as a backward-compatible alias; reject flag conflicts, invalid BCP 47 tags, and `supported` entries colliding with `base` without writing files.
- `ddd-schema`: Update language conventions in `ddd-driven` schema templates and `ddd-workflow` skill to reference `locale.base` and `locale.supported` with `base` / 基調 terminology.
- `reference-examples`: Migrate the four Ordering reference examples to `locale: { base: "en", supported: ["ja"] }` with default Web UI rendering in `en` and runtime switching to `ja`, verifying both locales in browser and integration tests.

## Impact

- **CLI & core modules**: `src/config.js`, `src/cli.js`, `src/i18n.js`, `src/verifier.js`, `src/installer.js`, `src/skeletons/common_docs.js`, `src/skeletons/{typescript,python,go,rust}.js`
- **Schema, skills & docs**: `schemas/ddd-driven/schema.yaml`, `schemas/ddd-driven/templates/{design,tasks}.md`, `skills/ddd-workflow/SKILL.md`, `README.md`
- **Reference examples**: `examples/{typescript,python,go,rust}/` (`ai-ddd.config.json`, `openspec/config.yaml`, `AGENTS.md`, distributed `openspec/schemas/ddd-driven/` and `.*skills/ddd-workflow/SKILL.md`, `src/main.*` / `cmd/server/main.go`, `scripts/test-integration.sh`, `docs/testing/integration/order-management{,.ja}.md`)
- **Tests**: `tests/cli.test.mjs`, `tests/governance.test.mjs`
- **Specs**: `openspec/specs/{localization,cli-installer,ddd-schema,reference-examples}/spec.md`
- **Non-scope**: Root AI-DDD repository document translation (handled in `ISS-0011-CHORE`), `ai-ddd-translation` comment header syntax changes, and `ddd-driven` schema graph version bump (remains `version: 4`).
