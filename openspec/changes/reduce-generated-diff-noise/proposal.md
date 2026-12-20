# Proposal
Issue: ISS-0023-CHORE

## Why
Reviewers have to scroll through large diffs from machine-generated files such as `docs/roadmap.md`, `docs/roadmap.ja.md`, and `docs/traceability/matrix.md`. Marking generated artifacts with `linguist-generated=true` collapses them in GitHub PR diffs while keeping human-reviewed translation files visible.

## What Changes
- Add a repository-root `.gitattributes` file marking generated artifacts (`docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, `examples/*/docs/traceability/matrix.md`) with `linguist-generated=true`.
- Keep translation files (e.g., `**/*.ja.md`, `openspec/specs/**/spec.*.md`) uncollapsed per ISS-0023-CHORE#1 Option B.
- Add `.github/pull_request_template.md` explaining that generated files are collapsed and diff review is delegated to source files and CI regeneration checks.
- Verify that generated files carry a "do not edit" header comment.

## Impact
- Repository root: `.gitattributes`
- GitHub PR UX: `.github/pull_request_template.md`
- Issue/roadmap: `docs/issues/ISS-0023-CHORE.md`, `docs/issues/ISS-0023-CHORE.ja.md`, `docs/roadmap.md`, `docs/roadmap.ja.md`
- Decided parameters:
  - ISS-0023-CHORE#1: Option B (Do not collapse translation files)
  - ISS-0023-CHORE#2: Option A (`.gitattributes` at the repository root)
