# Proposal

Issue: ISS-0018-FEATURE

## Why

Reviewers opening post-change or post-archive PRs currently have to manually reconstruct intent, reading order, requirement-to-file mappings, and which checks CI already ran versus what requires human judgment. An explicit guide generator producing `docs/reviews/<change>/guide.md` and an updated PR template cut review overhead without bloating the PR body or duplicating CI checks.

## What Changes

- Extend `src/reviews.js` with `generateReviewGuide({ targetDir, change, base, write })`, outputting `docs/reviews/<change>/guide.md` for both active and archived changes with Issue/Change metadata, reading order, Requirements/Scenarios, REQ-to-file mapping, safe evidence index reference, CI-delegated vs human-focused checklist split, `.gitattributes` collapsing note, and compact PR body snippet (never auto-posting to GitHub).
- Wire `ai-ddd review --write --change <name>` and `ai-ddd review guide --change <name>` in `src/cli.js` (and fix top-level `ai-ddd review --help` routing).
- Update existing `.github/pull_request_template.md` in place with `Issue`, `Change`, `Base Branch`, `Mode`, `Review-Unit`, `docs/reviews/<change>/guide.md` & `evidence/index.md` links/references, reading order, and human-focused checklist.
- Extend `tests/reviews.test.mjs` and record verification evidence.

## Capabilities

### New Capabilities

- `review-guide`: Explicit generation of persistent human review guides under `docs/reviews/<change>/guide.md` separating CI-delegated mechanical checks from human-focused review items.

### Modified Capabilities

- `pre-review-sync`: Update `.github/pull_request_template.md` to reference the generated review guide, evidence index, reading order, `Mode`/`Review-Unit`, and human-focused checklist.

## Impact

- Modified modules: `src/reviews.js`, `src/cli.js`, `.github/pull_request_template.md`, `tests/reviews.test.mjs`.
- Non-breaking additive command and template update.
