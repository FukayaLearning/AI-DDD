# Proposal
Issue: ISS-0019-FEATURE

## Why

The pre-review CI gate does not yet run `ai-ddd evidence --check`, `openspec validate --strict`, docs link verification, `AGENTS.md`/`CLAUDE.md` synchronization, or traceability matrix freshness checks, and `ai-ddd verify` lacks a CLI `--profile <ddd|docs>` flag. Adding these mechanical checks catches incomplete artifacts before human review and satisfies the prerequisite for autonomous HOTL/HOOTL merging (`ISS-0059-FEATURE`).

## What Changes

- Add `src/docs-links.js` (`checkDocsLinks`) scanning `README*.md`, `AGENTS*.md`, `CLAUDE*.md`, `docs/**/*.md`, `openspec/specs/**/*.md`, and `examples/{typescript,python,go,rust}/**/*.md` for broken relative links and anchors with `file:line` reporting.
- Add `checkAgentsClaudeSync(targetDir)` in `src/verifier.js` checking `AGENTS.md` === `CLAUDE.md` and `AGENTS.ja.md` === `CLAUDE.ja.md` (after line 1 translation header).
- Add `--profile <ddd|docs>` flag to `ai-ddd verify` overriding `config.verification.profile`, and extend `"docs"` profile to run translations, glossary, roadmap, evidence (skipping cleanly when 0 active changes exist), docs links, and `AGENTS.md`/`CLAUDE.md` sync.
- Update `verifyEvidence` (`src/evidence.js` and `src/cli.js`) to return `skipped: true` and print a `SKIP:` log when no active OpenSpec changes exist and `--change` is omitted.
- Check traceability matrix freshness when `docs/traceability/matrix.md` exists under `ddd` profile (`src/tracer.js` / `src/verifier.js`).
- Extend `.github/workflows/pr-check.yml` with `verify --profile docs`, `evidence --check`, active-change `openspec validate --strict` + `openspec validate --specs`, `diff -u AGENTS.md CLAUDE.md`, and example traceability freshness checks.
- Decided parameters from `ISS-0019-FEATURE`:
  - #1 (Option B): Provide `verify --profile docs` limited to docs/i18n/roadmap/evidence/links/agent-doc sync.
  - #2 (Option B): Skip `evidence --check` when no active change exists and log the skip.
  - #3 (Option B): Docs link check covers `README`, `docs`, `openspec/specs`, and `examples`.

## Capabilities

### New Capabilities

*(None.)*

### Modified Capabilities

- `cli-installer`: Adds `--profile <ddd|docs>`, docs-link checking, `AGENTS.md`/`CLAUDE.md` sync verification, traceability matrix freshness checking, and zero-active-change skip logging in `evidence --check`.
- `pre-review-sync`: Extends `.github/workflows/pr-check.yml` with artifact completeness gates.

## Impact

- New: `src/docs-links.js`, `tests/docs-links.test.mjs`.
- Modified: `src/verifier.js`, `src/evidence.js`, `src/tracer.js`, `src/cli.js`, `.github/workflows/pr-check.yml`, `tests/run-all.mjs` (plus any genuinely broken doc links discovered by `checkDocsLinks(".")`).
