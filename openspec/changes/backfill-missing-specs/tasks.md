# Tasks

## 1. Spec Sync, Translations, and Verification
- [x] 1.1 Sync delta specs (`cli-installer`, `pre-review-sync`, `spec-leakage`, `toolchain-doctor`) into `openspec/specs/` using `openspec-sync-specs` and validate with `openspec validate --specs`.
- [x] 1.2 Author and stamp Japanese translations for updated/new main specs (`openspec/specs/{cli-installer,pre-review-sync,spec-leakage,toolchain-doctor}/spec.ja.md`) and active change artifacts (`openspec/changes/backfill-missing-specs/i18n/ja/`).
- [x] 1.3 [verify] Update `ISS-0049-CHORE` status to `review`, re-stamp its `.ja.md` sibling, regenerate roadmap, run full verification (`openspec validate`, Japanese RFC 2119 phrasing check, `roadmap --check --base origin/master`, `glossary --check`, `verify`, `evidence --check`, `npm test -- --require-all`, `npm run verify:examples`), and record evidence under `evidence/1.3/` and `evidence/index.md`.
