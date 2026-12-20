# Design

## Context
See `proposal.md` and `ISS-0034-FEATURE`. `master` currently has no branch protection (`404`) and `allow_auto_merge` is `false`, so the follow-up PR strategy must support both auto-merge (when enabled in repository settings) and direct merge (when unprotected).

## Architecture & Decisions

### 1. Deterministic CLI Command (`src/post-merge.js` + `ai-ddd roadmap --close`)
Keep all matching, archiving, status-updating, translation re-stamping, and roadmap regeneration in a pure Node.js module (`src/post-merge.js`) with zero network calls and zero AI dependency:
- Inputs:
  - `--target <dir>` (default `.`)
  - `--changed-files <path>` (newline-delimited list of file paths modified by the merged PR)
  - `--pr-title <text>` / `--pr-body-file <path>` (fallback metadata when no change diff matched)
  - `--date <YYYY-MM-DD>` (optional archive date override for deterministic tests; defaults to UTC today)
  - `--dry-run` (plan without writing)
  - `--json` (structured report)
- Target identification:
  1. Extract distinct active change names from `changedFiles` matching `^openspec/changes/([^/]+)/` where `<change> !== "archive"`.
  2. For each active change that exists on disk, read `proposal.md` and extract `Issue:` via `findProposalIssueLine` (reused from `src/roadmap.js`).
  3. Only if zero issue IDs were found via changed `proposal.md` files, scan `prTitle` + `prBody` for explicit `ISS-<NNNN>-<TYPE>` / `ISS2-<NNNN>-<TYPE>` IDs and GitHub closing keywords (`Closes #N`, `Fixes #N`, `Resolves #N`) mapped to `docs/issues/`. If a matched issue carries an active `change:`, include that change in the archive list.
  4. If zero issues and zero changes match, return `{ ok: true, skipped: true }`.
  5. Process every matched change and issue sequentially (never skip extra matched items).
- Mutation steps (skipped on `--dry-run`):
  1. Move each active `openspec/changes/<change>/` to `openspec/changes/archive/<YYYY-MM-DD>-<change>/` (`--skip-specs` equivalent; spec sync already ran before PR creation). Fail without overwriting if the destination already exists.
  2. Update only the YAML front-matter `status:` line in each matched `docs/issues/ISS-*.md` to `status: done` (idempotent if already `done` or `rejected`).
  3. For each updated base issue file, re-stamp any derived locale sibling (`ISS-*.<locale>.md`) using `stampTranslationFile` from `src/i18n.js`.
  4. Regenerate `docs/roadmap.md` and `docs/roadmap.ja.md` via `loadIssueFiles` + `writeRoadmap`.
  5. Return sorted unique `githubIssueNumbers` parsed from each matched issue's `source` URL (or numeric `id` field).

### 2. GitHub Actions Workflow (`.github/workflows/post-merge-close.yml`)
- Trigger: `pull_request` on `branches: [master]`, `types: [closed]`.
- Guard: `github.event.pull_request.merged == true && !startsWith(github.head_ref, 'chore/close-issue-')`.
- Permissions: `contents: write`, `pull-requests: write`, `issues: write`.
- Collects changed files, PR title, and PR body via `gh pr view`.
- Runs `node bin/ai-ddd.js roadmap --close ... --json`.
- If `skipped` or no git diff exists, exits `0` cleanly.
- Runs `node bin/ai-ddd.js roadmap --check --target .` and `node bin/ai-ddd.js verify --target .` before pushing.
- Creates `chore/close-issue-pr-<PR_NUMBER>`, commits, pushes, opens follow-up PR with `Closes #N` for each GitHub Issue number.
- Checks `allow_auto_merge` via GitHub API: uses `gh pr merge --auto --merge --delete-branch` when `true`, otherwise `gh pr merge --merge --delete-branch` (tolerating branch protection rejection by leaving the PR open with a warning log).

### 3. Pre-PR vs Post-Merge Workflow Documentation
Update `docs/issue-rules.md` to note that contributors run `openspec sync` before PR creation and that post-merge archiving/closure/roadmap regeneration runs automatically via `.github/workflows/post-merge-close.yml`.

## Risks / Trade-offs
- Because `GITHUB_TOKEN` PRs do not trigger `pull_request` checks on `master` unless a PAT/App is used, running `roadmap --check` and `verify` inside `post-merge-close.yml` ensures the follow-up PR is already verified before merging.
- Multiple matched issues in a single PR are all closed sequentially as decided in `ISS-0034-FEATURE#5`.
