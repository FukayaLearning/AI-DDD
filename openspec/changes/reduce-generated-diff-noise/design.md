# Design

## Approach
1. Place `.gitattributes` at the repository root (ISS-0023-CHORE#2 Option A) so generated artifacts across `docs/` and `examples/` are managed in one place.
2. Mark only deterministic machine-generated outputs with `linguist-generated=true`:
   - `docs/roadmap.md`
   - `docs/roadmap.ja.md`
   - `docs/traceability/matrix.md`
   - `examples/*/docs/traceability/matrix.md`
3. Explicitly do **not** mark translation files (`**/*.ja.md`, `openspec/specs/**/spec.*.md`) as `linguist-generated=true` (ISS-0023-CHORE#1 Option B), because humans review translation meaning in PR diffs.
4. Add `.github/pull_request_template.md` with a concise reminder that generated files are collapsed and that reviewers should inspect source files and CI regeneration checks.

## Verification
- Run `git check-attr linguist-generated` on generated files (expect `true`) and translation files (expect `unspecified`).
- Check that existing generated files in the repo start with a `do not edit` comment.
- Run `node bin/ai-ddd.js roadmap --check --target .`, `node bin/ai-ddd.js glossary --check --target .`, and `node bin/ai-ddd.js verify --target .`.
