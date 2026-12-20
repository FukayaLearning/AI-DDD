---
id: ISS-0010-FEATURE
status: done
category: QUAL
agreed: 2026-11-30
change: roadmap-and-issue-ids
source: https://github.com/FukayaLearning/AI-DDD/issues/10
title: docs/roadmap.md and issue ID system, verified by ai-ddd
title_ja: docs/roadmap.md と課題ID 体系を整備し、ai-ddd で検査する
---

# ISS-0010-FEATURE: docs/roadmap.md and issue ID system, verified by ai-ddd

## Request

We want to manage issues to work on inside the repository. We do not want GitHub Issues to be the starting point of changes. We want the issue type to be recognizable from its number.

## Issue

- There is no place to manage issues. GitHub Issues are filed by humans and can be edited or deleted, so relying on them as the basis for implementation loses reproducibility.
- An Issue number alone does not tell a human what kind of issue it is.
- Pre-agreement ideas and agreed, startable issues get mixed in the same place.
- Putting Status inside a single `roadmap.md` causes merge conflicts between branches working on separate issues.

## Separation of Responsibilities

- GitHub Issue = Forum for pre-agreement ideas, drafts, and discussion. Filed by humans.
- `docs/issues/ISS-<NNNN>-<TYPE>.md` = Only items humans explicitly agreed are ready to start. Do not create files for items still under discussion.
- The agreement signal is an explicit execution instruction in chat or an Issue comment.
- The commit adding the per-issue file is the agreement evidence. The Issue is supplementary source information (since it can be edited or deleted).
- `docs/roadmap.md` is a view generated from `docs/issues/` and must not be edited by hand. Because it is generated, conflicts are resolved by regenerating.
- An issue is an intermediate stage not yet refined into a request. Refine it into a request through dialogue.

## Expected State

### Issue ID

`ISS-<NNNN>-<TYPE>`

- `NNNN`: Zero-padded 4-digit GitHub Issue number (e.g., Issue #10 → `0010`)
- `TYPE`: Work type. Assigned when the Issue is filed and frozen thereafter.
  - `FEATURE`: Adds user-visible behavior or capability
  - `HOTFIX`: Fixes a defect in existing behavior
  - `CHORE`: Everything else (docs, translation, conventions, tooling)
- Example: `ISS-0010-FEATURE`
- When Issue numbers exceed 4 digits, migrate to the `ISS2-...` namespace.

### Rank (Priority)

- Managed via GitHub Issue labels: `rank:critical` / `rank:high` / `rank:medium` / `rank:low`
- Not stored in the ID or per-issue file. Priority is a planning attribute that changes, so embedding it in the ID makes references and evidence go stale.

### Source of truth: `docs/issues/`

- Place one file per issue in a flat directory: `docs/issues/ISS-0010-FEATURE.md`
- Never move file paths. Changing Status edits a single line in that issue's file, avoiding conflicts with other issue branches.
- front-matter: `id` / `status` / `category` / `agreed` / `change` / `source` / `title` / `title_ja`
- `status`: `ready` / `proposed` / `review` / `done` / `hold` / `rejected`
- `category`: `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL`
- Does not store `rank` (GitHub labels are authoritative).
- Record Request, Issue, Expected State, and Parameters (decided values) in the body.

### roadmap (generated artifact)

- Generate `docs/roadmap.md` (English base) + `docs/roadmap.ja.md` from `docs/issues/`.
- Columns: `ID` / `Category` / `Title` / `Agreed` / `Change` / `Status`
- Omit `done` and `rejected` from the roadmap.
- Generate with `ai-ddd roadmap --write` and verify with `ai-ddd roadmap --check`.
- Do not edit generated artifacts by hand. Resolve conflicts by regenerating (same pattern as `docs/traceability/matrix.md`).

### Traceability Chain

`ISS-0010-FEATURE --> declared by proposal.md --> REQ-<CTX>-NNN --> SCN- --> UT-/IT- --> @implements`

- Place the single line `Issue: ISS-0010-FEATURE` immediately after `# Proposal` in proposal.md.
- 1 Issue = 1 Request = 1 Change
- 1 Request = N Requirements (`REQ-`)
- When 2 independent requests emerge, split the issue

### Verification (`ai-ddd roadmap --check`)

- Add as a separate subcommand (separate from `trace --check`; root specs do not have REQ IDs, so they cannot coexist).
- Checks:
  - ID format (`ISS-` / `ISS2-`), and match between filename and front-matter `id`
  - Duplicate IDs
  - Allowed values for `status` and `category`
  - Date format of `agreed`
  - Presence of `change` for `proposed` and later statuses
  - ISS declared by proposal.md exists in `docs/issues/`
  - No collision with existing `REQ-` / `SCN-` / `UT-` / `IT-`
  - `docs/roadmap.md` is up to date (generated artifact freshness)
- Provided as a common CLI feature; skipped in projects without `docs/issues/`.

## Parameters

- [x] 1. Completed issues: Omit from roadmap (`done` / `rejected` are omitted from roadmap)
- [x] 2. Chain declaration: `Issue:` line immediately after `# Proposal` in proposal.md
- [x] 3. Check location: Separate subcommand `ai-ddd roadmap --check`
- [x] 4. Roadmap language: English base + `roadmap.ja.md`
- [x] 5. Roadmap columns: `ID` / `Category` / `Title` / `Agreed` / `Change` / `Status`
- [x] 6. Allowed Status values: `ready` / `proposed` / `review` / `done` / `hold` / `rejected`
- [x] 7. When ID is frozen: Assign Type when filing the Issue and freeze thereafter
- [x] 8. Scope of application: Common CLI feature; roadmap usage is optional
- [x] 9. hotfix: Require an Issue
- [x] 10. Exceeding 4 digits: Migrate to the `ISS2-...` namespace
- [x] 11. Issues without a GitHub Issue: Require filing an Issue
- [x] 12. Migrating the 8 existing items: Discard old IDs and keep only new IDs (no mapping table kept)
- [x] 13. Storage layout: Flat `docs/issues/` + front-matter (no path moves)
- [x] 14. Role of roadmap: Generated view from `docs/issues/` (no manual edits)
- [x] 15. Agreement evidence: Commit adding the per-issue file
- [x] 16. Language of per-issue files: Split out into `ISS-0013-CHORE` (English base + ja sibling)
- [x] 17. `ISS2-` switchover condition: Follow the `ISS2-10000` definition in the spec (no need to revisit when reached)
- [x] 18. Notes on old IDs: None

## Discussion Summary (Key Points)

- Compared human / AI / CLI / GitHub as the numbering authority. Adopted GitHub auto-numbering for Number to eliminate manual max+1 and AI guesswork.
- Rejected embedding Rank in IDs because every priority change would move IDs, references, and committed evidence. Moved to GitHub labels.
- Adopted a flat one-file-per-issue layout because keeping Status in a single `roadmap.md` causes branch conflicts. Status is one line in front-matter and does not conflict with other issues.
- Made `roadmap.md` a generated view from `docs/issues/` to eliminate manual edit conflicts.
- Enforced 1 Issue = 1 Request = 1 Change; split issues when independent requests emerge. Keeps the chain linear to simplify mechanical verification and human review.

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/10
- Agreed date: 2026-11-30
- Note: Agreement evidence resides in the commit adding the per-issue file (the Issue is supplementary because it can be edited or deleted)
