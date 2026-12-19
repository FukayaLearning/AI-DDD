---
id: ISS-0011-CHORE
status: proposed
category: LOC
agreed: 2026-11-30
change: english-base-root-docs
source: https://github.com/FukayaLearning/AI-DDD/issues/11
title: Make root repository docs English-base with supported-language siblings
title_ja: リポジトリ自身のドキュメントを英語基調にし、サポート言語派生（.ja.md 等）を整備する
---

# ISS-0011-CHORE: Make root repository docs English-base with supported-language siblings

## Request

Standardize the AI-DDD repository's own documentation to English base (documents with `en` as the base language) and make it possible to generate and maintain supported-language siblings (starting with Japanese `ja`) as `~.<lang>.md` (e.g., `~.ja.md`). This issue also absorbs the scope of the former `ISS-0013-CHORE` (converting `docs/issues/ISS-*.md` to English base with `.ja.md` siblings).

## Issue

- `docs/concept.md`, `docs/glossary.md`, and `docs/roadmap.md` are English base + `.ja.md` siblings, but other major documents in the repository have inconsistent language policies.
- Of the 11 root specs in `openspec/specs/*/spec.md`, 7 are Japanese-only, 2 mix Japanese and English, and 2 are English-only, with no `.ja.md` siblings.
- `docs/issue-rules.md` and `docs/issues/ISS-*.md` contain Japanese bodies inside English filenames. In addition, `loadIssueFiles` reads all `docs/issues/*.md` files, so placing `ISS-*.ja.md` causes `roadmap --check` to fail.
- `README.md` also has no `.ja.md` sibling.
- Translation source (base document) SHA-256 stamping and staleness checks (such as self-checks via `ai-ddd verify`) are not applied to the root repository itself.
- Remaining "英語マスター" ("English master") wording in places like `docs/glossary.ja.md` also needs to be aligned to "English base" (base document).

## Expected State

- Standardize the AI-DDD repository's target documents to English base (`<name>.md`), place supported-language siblings (starting with `ja`) alongside them as `<name>.<lang>.md`, and stamp translation source SHA-256 hashes with `ai-ddd i18n stamp`.
- Incorporate the language and sibling rules for `docs/issues/ISS-*.md` (including excluding sibling files like `.ja.md`) into the `issue-roadmap` spec and `roadmap --check`.
- Enable mechanical checking of missing and stale translations on the root repository itself (integrating with the base-language + supported-language mechanism built under `ISS-0013-CHORE`).

## Parameters

* [x] 1. Which of root `README.md` / `AGENTS.md` / `CLAUDE.md` / `docs/issue-rules.md` to include in English-base + supported-language sibling (`.ja.md`) scope: Option B (`openspec/specs/**`, `docs/issue-rules.md`, `docs/issues/ISS-*.md`, `README.md`, `AGENTS.md`, `CLAUDE.md`)
  * [ ] Option A: Include `openspec/specs/**`, `docs/issue-rules.md`, `docs/issues/ISS-*.md`, and `README.md`, keeping `AGENTS.md`/`CLAUDE.md` English-only (Recommended: Lets humans review human-facing docs in their native language while avoiding dual maintenance and semantic drift in AI instructions)
  * [x] Option B: In addition to Option A, include `AGENTS.md`/`CLAUDE.md` in supported-language sibling (`.ja.md`) scope (Note: Translating AI instructions creates dual maintenance and risks semantic drift)
  * [ ] Option C: Include only `openspec/specs/**` and files under `docs/`, keeping `README.md` English-only (Note: Makes the entry document harder for Japanese speakers to read)
* [x] 2. How to convert existing `docs/issues/ISS-*.md` (Japanese bodies) to English base: Option B (bulk-convert all 21 existing files to English base and add `.ja.md` siblings)
  * [ ] Option A: Grandfather existing files in Japanese and adopt English base + `.ja.md` for new/modified files (`loadIssueFiles`/`roadmap --check` exclude sibling files, and siblings have no front-matter and are stamped with translation hashes) (Recommended: Keeps diff noise and review load low while preserving consistency for new files)
  * [x] Option B: Bulk-convert all existing `docs/issues/ISS-*.md` to English base and add `.ja.md` siblings (Note: Temporarily creates a large translation diff)
* [x] 3. Strategy for ensuring translation reproducibility: Option A (use `docs/glossary.md` / `docs/glossary.ja.md` as the reference glossary, enforced via mechanical checks + human review)
  * [x] Option A: Reference `docs/glossary.md` / `docs/glossary.ja.md` as the standard glossary and ensure terminology consistency through mechanical checks + human review (Recommended: Integrates with the existing glossary to reduce terminology drift)
  * [ ] Option B: Rely on AI translation with only SHA-256 hash stamping (staleness detection) (Note: Cannot mechanically prevent terminology drift)
* [x] 4. Self-check approach for the root repository itself (integrating with `ISS-0013-CHORE` multilingual config): Option A (add `locale: { base: "en", supported: ["ja"] }` and a docs-only self-check profile at the root)
  * [x] Option A: Configure base language `en` and supported languages `["ja"]` at the root and verify with a self-check profile limited to docs/i18n/roadmap (Recommended: Avoids false positives since the root does not have a 4-layer code layout, while detecting translation staleness with the same mechanism as the product)
  * [ ] Option B: Check with a root-specific script separate from `ai-ddd verify` (Note: Duplicates verification logic with the product CLI)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/11
- Agreed date: 2026-11-30 (revised on 2026-12-19 to absorb the per-issue English-base scope of former `ISS-0013-CHORE` and cover repository-wide English-base docs + supported-language siblings)
