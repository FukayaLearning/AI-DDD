---
id: ISS-0034-FEATURE
status: ready
category: TOOL
agreed: 2026-12-20
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/34
title: Automate issue and roadmap closure on PR merge to master
title_ja: master への PR マージ時に Issue とロードマップを自動クローズする
---

# ISS-0034-FEATURE: Automate issue and roadmap closure on PR merge to master

## Request

When a pull request is merged into `master`, automatically close the linked Issue and update the roadmap via a deterministic CI pipeline without depending on an AI agent.

## Problem

- Currently, after a PR is merged into `master`, updating the pre-issue `status` to `done`, closing the GitHub Issue, regenerating `docs/roadmap.md` / `docs/roadmap.ja.md`, and archiving the OpenSpec change must be performed manually or by an AI agent in a follow-up commit (e.g., `c98202c` after PR #33).
- Relying on manual steps or AI execution risks stale `status` values, unclosed GitHub Issues, out-of-sync roadmaps, and inconsistent post-merge commits.
- There is no automated post-merge workflow in `.github/workflows/` (only `.github/workflows/pr-check.yml` runs on pre-review PR events).

## Expected State

- A deterministic GitHub Actions pipeline (and/or CLI command invoked by it) runs automatically when a PR is merged into `master`.
- It identifies the target `ISS-<NNNN>-<TYPE>` deterministically, updates the pre-issue `status` to `done`, regenerates `docs/roadmap.md` / `docs/roadmap.ja.md`, and closes the corresponding GitHub Issue.
- No AI agent invocation is required to complete post-merge issue and roadmap closure.
- Failures or ambiguities are surfaced clearly without corrupting repository state.

## Parameters

* [ ] 1. Pipeline trigger and execution mechanism
  * [ ] Option A: Add a GitHub Actions workflow triggered on `pull_request: types: [closed]` with `github.event.pull_request.merged == true`, calling a deterministic script/`ai-ddd` subcommand (Recommended: runs immediately on merge, has direct access to PR metadata, and keeps logic reusable and testable outside Actions)
  * [ ] Option B: Trigger on `push` to `master` and inspect the merge commit message/diff (Note: also handles direct merges, but loses direct PR metadata and requires extra API lookups)
  * [ ] Option C: Require closing edits inside the PR itself and only validate them in `pr-check.yml` (Note: avoids post-merge bot commits, but shifts the work back onto contributors/AI before merge)
* [ ] 2. How to identify the linked `ISS-<NNNN>-<TYPE>` from a merged PR
  * [ ] Option A: Parse `proposal.md` `Issue:` lines in the PR diff first, with fallback to explicit `ISS-<NNNN>-<TYPE>` / GitHub closing keywords (`Closes #N`) in the PR body/title (Recommended: reuses the repository's existing traceability source of truth while supporting doc-only PRs)
  * [ ] Option B: Parse only `Closes #N` / `ISS-<NNNN>-<TYPE>` from the PR title or body (Note: simpler, but breaks if a human omits the marker in the PR text)
  * [ ] Option C: Parse only from the PR branch name (e.g., `feat/issue-11-...`) (Note: brittle across branch naming variations)
* [ ] 3. How to reflect the updated pre-issue and regenerated roadmap onto `master`
  * [ ] Option A: Push a follow-up `chore(issues): ...` commit directly to `master` using a workflow token with `contents: write` (Recommended: completes closure immediately in one automated step; requires verifying branch protection rules allow the bot or GitHub App)
  * [ ] Option B: Open an automated follow-up PR to `master` and optionally enable auto-merge (Note: works with strict branch protection without bypasses, but leaves an extra PR cycle per merge)
  * [ ] Option C: Use `GITHUB_TOKEN` only to close the GitHub Issue and defer file updates to a manual commit (Note: leaves `docs/issues/` and `docs/roadmap*.md` stale after merge)
* [ ] 4. Whether to include OpenSpec change archiving (`openspec archive`) in the same post-merge pipeline
  * [ ] Option A: Archive the linked active OpenSpec change in the same post-merge step when `change:` is set and still active (Recommended: keeps `status: done` consistent with `openspec/changes/archive/` and matches current practice like `c98202c`)
  * [ ] Option B: Keep `openspec archive` out of scope and only update `status: done`, regenerate roadmap, and close the GitHub Issue (Note: smaller scope, but leaves active changes unarchived until handled separately)
* [ ] 5. Behavior when no issue is linked or multiple issues are referenced
  * [ ] Option A: Skip cleanly with an informational summary when zero issues are linked; fail (or comment on the PR without mutating `master`) when multiple or ambiguous issues are found (Recommended: supports maintenance PRs without issues while preventing accidental mass-closure)
  * [ ] Option B: Fail the workflow whenever zero issues are linked (Note: blocks legitimate non-issue PRs such as hotfix/typo fixes)
  * [ ] Option C: Close every matched issue automatically (Note: risks closing merely mentioned or related issues by mistake)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/34
- Agreed date: 2026-12-20
