# Proposal
Issue: ISS-0022-FEATURE

## Why
`ai-ddd roadmap --check` currently only checks front-matter value domains and whether a referenced change directory exists anywhere (active or archived). It does not detect `ready` issues with undecided parameters, `proposed`/`review` issues whose change is already archived, or `done` issues whose change is still active.

## What Changes
- Extend `checkRoadmap` in `src/roadmap.js` to verify:
  - Issues with `status: ready` have no undecided top-level parameter checkboxes (`- [ ]` or `* [ ]`) remaining in `## Parameters` / `## パラメーター` (ISS-0022-FEATURE#1 Option A).
  - Issues with `status: proposed` or `status: review` reference an **active** change (not archived).
  - Issues with `status: done` allow an empty `change` (ISS-0022-FEATURE#2 Option A), and when `change` is non-empty, it must be **archived** (not active).
- Manually migrate existing stale `ready` issues in `docs/issues/` (ISS-0022-FEATURE#3 Option A): move still-undecided issues to `status: hold`, and sync already-decided parameter checkboxes from GitHub.
- Add unit tests in `tests/roadmap.test.mjs` covering all new checks.
- Sync delta spec into `openspec/specs/issue-roadmap/spec.md` (with `i18n/ja/` translations).
- Rewrite awkward inline RFC 2119 keywords (`MUST` / `SHALL` / `MAY` / `SHOULD`) across all 12 `openspec/specs/*/spec.ja.md` files into natural Japanese sentences ending with parenthesized tags (`（MUST）` / `（SHALL）` / `（MAY）` / `（SHOULD）`), without modifying any English base `spec.md`.

## Impact
- `src/roadmap.js`
- `tests/roadmap.test.mjs`
- `docs/issues/ISS-*.md`, `docs/issues/ISS-*.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- `openspec/specs/issue-roadmap/spec.md`
- `openspec/specs/*/spec.ja.md` (all 12 Japanese sibling specs)
- Decided parameters:
  - ISS-0022-FEATURE#1: Option A (check `ready` only)
  - ISS-0022-FEATURE#2: Option A (allow empty `change` on `done`)
  - ISS-0022-FEATURE#3: Option A (fix stale statuses manually)
