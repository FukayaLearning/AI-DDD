# Proposal
Issue: ISS-0049-CHORE

## Why

Auditing PR #1 through PR #48 and all 22 directories under `openspec/changes/archive/` showed that all 14 archived changes containing `specs/` were already synced into `openspec/specs/`, and 5 documentation/license changes explicitly set `skip_specs: true`. However, 3 recently merged changes — PR #40 (`2026-12-26-reduce-generated-diff-noise` / `ISS-0023-CHORE`), PR #42 (`2026-12-27-spec-leakage-check` / `ISS-0021-FEATURE`), and PR #43 (`2026-12-28-toolchain-doctor` / `ISS-0024-CHORE`) — were proposed and archived without `specs/` delta files or `skip_specs: true`, leaving `openspec/specs/` out of sync with merged behavior.

## What Changes

- Author delta specs covering the merged observable behavior of PR #40, PR #42, and PR #43 across two existing capabilities (`cli-installer`, `pre-review-sync`) and two new capabilities (`spec-leakage`, `toolchain-doctor`).
- Sync those delta specs into `openspec/specs/` via `openspec-sync-specs` and validate with `openspec validate --specs`.
- Author and stamp Japanese sibling translations (`openspec/specs/{cli-installer,pre-review-sync,spec-leakage,toolchain-doctor}/spec.ja.md`) and active change translations under `openspec/changes/backfill-missing-specs/i18n/ja/`.
- Leave all existing directories under `openspec/changes/archive/` and all application source code (`src/*`, `tests/*`, `.github/*`, `examples/*`) unchanged.

## Capabilities

### New Capabilities

- `spec-leakage`: Mechanical detection of implementation leakage in English base OpenSpec specification files with default rule groups, incremental/changed-file scoping, and configurable `specLeakage` settings integrated into `ai-ddd verify`.
- `toolchain-doctor`: Local verification toolchain inspection (required language runtimes, distribution-conditional Docker, and Playwright headless Chromium), config/YAML distribution resolution, and pre-test toolchain parity checks in `tests/run-all.mjs`.

### Modified Capabilities

- `cli-installer`: Persist validated `distribution` in `ai-ddd.config.json` during `ai-ddd init`, forward `--base <ref>` and run spec-leakage checks during `ai-ddd verify` on `ddd-driven` projects, and add the `ai-ddd doctor` CLI subcommand.
- `pre-review-sync`: Enforce `npm test -- --require-all` (alongside glossary and root docs verification) in the CI pre-review gate, document `ai-ddd doctor` and CI-equivalent local test execution, and specify `.gitattributes` `linguist-generated=true` rules and `.github/pull_request_template.md` guidance for reducing generated-artifact diff noise.

## Impact

- `openspec/specs/cli-installer/spec.md`, `openspec/specs/cli-installer/spec.ja.md`
- `openspec/specs/pre-review-sync/spec.md`, `openspec/specs/pre-review-sync/spec.ja.md`
- `openspec/specs/spec-leakage/spec.md`, `openspec/specs/spec-leakage/spec.ja.md` (new)
- `openspec/specs/toolchain-doctor/spec.md`, `openspec/specs/toolchain-doctor/spec.ja.md` (new)
- `docs/issues/ISS-0049-CHORE.md`, `docs/issues/ISS-0049-CHORE.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- `openspec/changes/backfill-missing-specs/`
