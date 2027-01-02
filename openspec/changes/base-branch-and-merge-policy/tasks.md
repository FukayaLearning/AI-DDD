# Tasks

## 1. Base Branch Configuration & CLI Wiring

- [x] 1.1 Extend `src/config.js` with `DEFAULT_BASE_BRANCH`, `VALID_MERGE_METHODS`, `DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT`, `normalizeBaseBranch`, `detectGitDefaultBranch`, `formatMergeCommitSubject`, and optional `git` validation in `buildProjectConfig` / `loadProjectConfig`
- [x] 1.2 Wire `--base-branch` in `ai-ddd init`, config-driven base defaults in `ai-ddd pr-scope` and `ai-ddd loop init`, and base-branch/merge-commit guidance in `src/installer.js` (`buildOpenSpecConfig` and `buildAgentsMd`)

## 2. Policy Documentation & Root Configuration

- [x] 2.1 Add `git` config to root `ai-ddd.config.json`, create `docs/git-policy.md` (+ stamped `docs/git-policy.ja.md`), and update `AGENTS.md`, `CLAUDE.md` (+ stamped `.ja.md`), and `.github/pull_request_template.md`

## 3. Tests & Verification

- [x] 3.1 Add `tests/git-policy.test.mjs` covering base branch normalization, detection, config defaults/validation, `init --base-branch`, `loop init` inheritance, `pr-scope` default, and `formatMergeCommitSubject`; register in `tests/run-all.mjs`
- [ ] 3.2 [verify] Run `node tests/git-policy.test.mjs`, `npm test -- --require-all`, `node bin/ai-ddd.js verify --target .`, `node bin/ai-ddd.js roadmap --check --target .`, `node bin/ai-ddd.js glossary --check --target .`, and `openspec validate base-branch-and-merge-policy --strict`, capturing evidence under `openspec/changes/base-branch-and-merge-policy/evidence/3.2/`
