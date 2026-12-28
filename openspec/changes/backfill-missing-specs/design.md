# Design

## Context

See `proposal.md` for the audit findings and motivation. All three target changes (PR #40, #42, #43) are already implemented, merged, and archived on `master` without `specs/` delta files or `skip_specs: true`.

## Goals / Non-Goals

**Goals:**
- Capture the merged observable behavior of PR #40, #42, and #43 as OpenSpec delta specs grounded directly in the current codebase (`src/leakage.js`, `src/doctor.js`, `src/config.js`, `src/cli.js`, `src/verifier.js`, `tests/run-all.mjs`, `.gitattributes`, `.github/pull_request_template.md`, `.github/workflows/pr-check.yml`).
- Merge those delta specs into `openspec/specs/` using `openspec-sync-specs` and keep Japanese sibling translations (`spec.ja.md` and `i18n/ja/`) freshly stamped.

**Non-Goals:**
- Retroactively editing directories under `openspec/changes/archive/`.
- Modifying any source code, tests, workflows, or example projects (`src/*`, `tests/*`, `.github/*`, `examples/*`).
- Archiving `backfill-missing-specs` during this branch (leave active with `status: review` so `.github/workflows/post-merge-close.yml` archives it on merge).

## Decisions

### 1. Capability Mapping
- **PR #40 (`2026-12-26-reduce-generated-diff-noise` / `ISS-0023-CHORE`)** → `pre-review-sync` (ADDED requirement `Generated artifact diff noise reduction in pull requests`). PR #40 governs pull-request diff hygiene alongside the existing pre-review gate and documentation requirements.
- **PR #42 (`2026-12-27-spec-leakage-check` / `ISS-0021-FEATURE`)** → `cli-installer` (MODIFIED `Static architecture and coverage governance verification` to include `--base <ref>` and spec-leakage failure behavior) + new `spec-leakage` capability (default rule groups, English-base-only & incremental scoping, `specLeakage` config validation, `docs` profile skip).
- **PR #43 (`2026-12-28-toolchain-doctor` / `ISS-0024-CHORE`)** → `cli-installer` (MODIFIED `Interactive and non-interactive project initialization` for `distribution` persistence + ADDED `Local verification toolchain inspection command`) + `pre-review-sync` (MODIFIED `CI pre-review gate` and `Pre-review sync documentation` for `--require-all` and `ai-ddd doctor`) + new `toolchain-doctor` capability (probing & Playwright Chromium lookup, distribution-conditional Docker & config fallback, `tests/run-all.mjs` parity check).

Alternative considered: packing all leakage and doctor details into `cli-installer`. Rejected because `cli-installer` already has 9 requirements and separating durable subsystem behaviors matches existing repository capabilities (`change-evidence`, `issue-roadmap`, `post-merge-close`, `pre-review-sync`, `project-glossary`).

### 2. Preservation of Existing Archives and Translations
- Existing archived changes remain untouched to preserve historical commit/evidence integrity.
- All Japanese main specs (`openspec/specs/*/spec.ja.md`) use natural Japanese prose with parenthesized RFC 2119 tags (`（MUST）`, `（MUST NOT）`, `（SHALL）`) and English `### Requirement:` / `#### Scenario:` headings to match the existing 12 main specs and avoid deprecated wording (`English master` / `英語マスター`).
- Active change artifacts under `openspec/changes/backfill-missing-specs/i18n/ja/` mirror the English change artifacts and are stamped via `ai-ddd i18n stamp`.

### 3. Verification
- `openspec validate --specs` and `openspec validate backfill-missing-specs --strict`
- Non-parenthesized RFC 2119 token check on `openspec/specs/*/spec.ja.md`
- `node bin/ai-ddd.js roadmap --check --target . --base origin/master`
- `node bin/ai-ddd.js glossary --check --target .`
- `node bin/ai-ddd.js verify --target .`
- `node bin/ai-ddd.js evidence --check --change backfill-missing-specs`
- `npm test -- --require-all`
- `npm run verify:examples`

## Risks / Trade-offs

- [Drift between backfilled spec text and merged code] → Every requirement, rule regex, flag, error tag, and config field is cross-checked against `src/leakage.js`, `src/doctor.js`, `src/config.js`, `src/cli.js`, `src/verifier.js`, `tests/run-all.mjs`, `.gitattributes`, `.github/pull_request_template.md`, and `.github/workflows/pr-check.yml`.
- [Existing `MODIFIED` blocks accidentally dropping a scenario] → Full existing requirement bodies and every surviving scenario are copied verbatim into the delta specs before extending them, verified via `openspec validate --specs`.
