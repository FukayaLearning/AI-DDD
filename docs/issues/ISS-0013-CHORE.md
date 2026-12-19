---
id: ISS-0013-CHORE
status: done
category: LOC
agreed: 2026-12-19
change: base-and-supported-locales
source: https://github.com/FukayaLearning/AI-DDD/issues/13
title: Support required base language and optional supported languages in ai-ddd init and localization
title_ja: ai-ddd init と localization で基調言語（必須）・サポート言語（任意・複数）を指定できるようにする
---

# ISS-0013-CHORE: Support required base language and optional supported languages in ai-ddd init and localization

## Request

For projects created with `ai-ddd init`, allow specifying a required base language (`base`) and optional multiple supported languages (`supported`), and generate and verify derived documents (`~.<lang>.md`, or `i18n/<lang>/...` inside changes) and Web UI catalogs from the base-language documents (`<name>.md`). Also replace the existing confusing `master` wording with `base` wording.

## Problem

- The current `openspec/specs/localization/spec.md` and `src/config.js` hardcode the base language to `en` and use the confusing `locale.master` / "master" wording in config keys and spec text. In addition, derived languages can only handle a single `--locale <bcp47>`.
- The interactive prompt of `ai-ddd init` (`src/cli.js`) does not ask for language settings, and non-interactive flags cannot specify multiple supported languages.
- `src/i18n.js` (`verifyTranslations` / `verifyUiCatalogs`), `src/installer.js`, `src/skeletons/*` (common docs and TypeScript/Python/Go/Rust skeletons), `schemas/ddd-driven/`, and `skills/ddd-workflow/SKILL.md` all assume "`en` fixed + at most one derived language" and `master` wording.

## Expected Outcome

- `ai-ddd init` (both interactive and non-interactive) can specify the base language (required) and supported languages (optional, 0 or more) to generate the project config (`locale: { base, supported }` in `ai-ddd.config.json`), `openspec/config.yaml`, `AGENTS.md`, initial documentation, and the 4-language skeletons.
- `ai-ddd verify` and `ai-ddd i18n stamp` can verify derived documents (missing, stale, orphaned) and Web UI message catalog key parity for all supported languages relative to the base-language documents.
- `openspec/specs/localization/spec.md`, `openspec/specs/cli-installer/spec.md`, `schemas/ddd-driven/`, `skills/ddd-workflow/SKILL.md`, the 4-language examples (`examples/*`), and tests are synchronized with the new specification and `base` wording.

## Parameters

* [x] 1. Allowed language range and default value for the base language (required): Allow any BCP 47, required in interactive mode (default `en`), `en` when omitted with `--yes` (Option A)
  * [x] Option A: Allow any valid BCP 47 language tag. Prompt for the base language as a required item in interactive mode (default `en`), and use `en` when omitted in non-interactive (`--yes`) mode. If a language other than `en` (e.g., `ja`) is chosen as the base language, `.md` base documents use that language and supported languages (e.g., `en`) become `.en.md` derivatives (Recommended: directly matches the "base language (required)" request and works naturally for both non-English and English-first teams)
  * [ ] Option B: Allow any valid BCP 47 language tag, but require explicit specification of the base language flag even in `--yes` non-interactive mode (error when omitted) (Note: breaking change for existing `--yes` automation, tests, and CI calls)
  * [ ] Option C: Always fix the base language to `en` and allow specifying 0 or more supported languages only (Note: removes flexibility to choose the base language)
* [x] 2. CLI flag names and backward compatibility for existing `--locale`: Add `--base-locale` / `--supported-locales` + keep `--locale` compatible (error if combined) (Option A)
  * [x] Option A: Add `--base-locale <bcp47>` (base language) and `--supported-locales <csv>` (supported languages, optional, comma-separated, e.g., `ja,zh`), and keep the existing `--locale <bcp47>` as a backward-compatible alias (`base=en`, `supported=[<bcp47>]`, or `supported=[]` when `en` is specified). Error if combined (Recommended: matches the "base / supported" terminology, migrates without breaking existing users or tests, and avoids name collision with the programming-language `--lang` flag)
  * [ ] Option B: Remove `--locale` and keep only `--base-locale` / `--supported-locales` (Note: breaking change for existing CLI invocations)
  * [ ] Option C: Use `--base-lang` / `--supported-langs` flag names (Note: too similar to the existing programming-language flag `--lang typescript|python|go|rust` and confusing)
* [x] 3. Compatibility policy for new `ai-ddd.config.json` format `locale: { base, supported }` vs. old `{ master, user }`: Automatically convert old format in `loadProjectConfig` for backward compatibility (Option A)
  * [x] Option A: Automatically convert and load the old `{ master, user }` format in `loadProjectConfig` (`master` → `base`; `supported: [user]` if `user !== master`, else `[]`) (Recommended: allows migrating without breaking existing generated projects or examples)
  * [ ] Option B: Accept only the new `{ base, supported }` format and error on the old format to prompt migration (Note: breaking change for existing generated projects)
* [x] 4. Web UI message catalogs and default display language when multiple supported languages are specified: Generate and check catalogs for base language + all supported languages, and always default display to the base language (Option B)
  * [ ] Option A: Always require the base-language catalog, and generate and key-parity-check `<lang>.<ext>` catalogs for each supported language (switchable to any language via `APP_LOCALE`. Default display is the first supported language if any is specified, otherwise the base language; generate real text for known `en`/`ja` and placeholder templates for other BCP 47 tags) (Recommended: maintains compatibility with existing `examples/*` — English base + Japanese display — while consistently supporting multiple supported languages)
  * [x] Option B: Generate catalogs for the base language + all supported languages, but always default display to the base language when `APP_LOCALE` is unset (Note: changes the behavior of existing `examples/*`, which use English base with `ja` as the default display)
  * [ ] Option C: Support multiple supported languages only for documents (`*.<lang>.md` / `i18n/<lang>/`), and limit Web UI catalogs to base language + the first 1 language (Note: creates an inconsistency in supported-language handling between docs and UI)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/13
- Agreed: 2026-12-19 (the former per-issue English-base conversion in `ISS-0013-CHORE` was merged into `ISS-0011-CHORE`; following the frozen-ID rule, the content was revised to this request under the same `ISS-0013-CHORE` ID)
