# Tasks

## 1. Hotfix Implementation
- [x] 1.1 Update `.github/workflows/post-merge-close.yml` to verify `state == MERGED` and explicitly call `gh issue close` for each number in `githubIssueNumbers`.
- [x] 1.2 Add `close-issues-after-followup-merge` job for deferred (`--auto`/manual) merges of `chore/close-issue-*` follow-up PRs (PR #38 review feedback).

## 2. Verification
- [x] 2.1 [verify] Validate workflow YAML syntax and run `roadmap --check`, `glossary --check`, `verify`, `node tests/post-merge.test.mjs`, and `npm run verify:examples`, recording evidence under `openspec/changes/hotfix-close-issue-on-bot-merge/evidence/2.1/`.
