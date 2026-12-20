# Tasks

## 1. Implementation
- [x] 1.1 Add repository-root `.gitattributes` marking generated artifacts with `linguist-generated=true` while leaving translation files uncollapsed.
- [x] 1.2 Add `.github/pull_request_template.md` documenting that generated files are collapsed and diff review is delegated to source files and CI regeneration checks.
- [x] 1.3 [verify] Verify `git check-attr linguist-generated` behavior and "do not edit" headers on existing generated files, recording evidence under `evidence/1.3/`.

## 2. Final Verification
- [x] 2.1 [verify] Update `ISS-0023-CHORE` status to `review`, regenerate roadmap, run `roadmap --check`, `glossary --check`, `verify`, and `evidence --check`, recording evidence under `evidence/2.1/`.
