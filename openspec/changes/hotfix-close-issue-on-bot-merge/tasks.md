# Tasks

## 1. Hotfix Implementation
- [x] 1.1 Update `.github/workflows/post-merge-close.yml` to verify `state == MERGED` and explicitly call `gh issue close` for each number in `githubIssueNumbers`.

## 2. Verification
- [ ] 2.1 [verify] Validate workflow YAML syntax and run `roadmap --check`, `glossary --check`, `verify`, `node tests/post-merge.test.mjs`, and `npm run verify:examples`, recording evidence under `openspec/changes/hotfix-close-issue-on-bot-merge/evidence/2.1/`.
