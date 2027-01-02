# GitHub Issue / Pre-Issue Rules

This document defines the operational rules for GitHub Issues and pre-issues (`docs/issues/ISS-*.md`) in AI-DDD. For machine-verified rules, see `openspec/specs/issue-roadmap/spec.md`.

## 1. Division of Roles

- **GitHub Issue** = place for tentative ideas, proposals, and discussion before commitment. Opened by humans.
- **pre-issue** = record of issues that a human explicitly instructed to register or update. Stored one file per issue at `docs/issues/ISS-<NNNN>-<TYPE>.md`.
- The commit that adds a pre-issue is the durable record of agreement. The GitHub Issue is supplementary information (it can be edited or deleted).
- When a human instructs registering or updating GitHub Issues and pre-issues, **that instruction itself is the agreement**. AI must never withhold a pre-issue by deciding on its own that it is "unagreed".
- Issue IDs are numbered from the GitHub Issue number (`ISS-<NNNN>-<TYPE>`). `TYPE` is assigned at creation and frozen thereafter.

## 2. Synchronizing GitHub Issues and Pre-Issues

- Whenever a pre-issue is added or updated, update the **body** of the corresponding GitHub Issue to match. Do not rely solely on comments.
- Keep the Parameters section in the GitHub Issue body in the same format and numbering as the pre-issue.
- Format the GitHub Issue title as `ISS-<NNNN>-<TYPE>: <title_ja>`.
- On PR creation, run `openspec sync` (not `openspec archive`) so review feedback can be addressed with `openspec update change`.
- On PR merge into `master`, `.github/workflows/post-merge-close.yml` runs `ai-ddd roadmap --close` to archive the merged PR's active change(s), set the pre-issue `status` to `done`, re-stamp derived locale siblings (e.g., `.ja.md`), regenerate `docs/roadmap.md` / `docs/roadmap.ja.md`, and open a follow-up PR with `Closes #N` to close the GitHub Issue(s).

## 3. Pre-Issue Front-Matter

```yaml
---
id: ISS-<NNNN>-<TYPE>
status: ready | proposed | review | done | hold | rejected
category: BUG | QUAL | DOC | LOC | ARCH | TOOL
agreed: YYYY-MM-DD
change: <change-name>   # required from 'proposed' onward
source: https://github.com/<owner>/<repo>/issues/<NNNN>
title: <English title>
title_ja: <Japanese title>
---
```

- Do not include `rank`. Priority is managed with GitHub labels.
- While `status` is `ready`, undecided parameters may remain open. Decide them when starting work.

## 4. Writing Parameters

Collect variable aspects of an issue in the `## Parameters` (`## パラメーター`) section. Leave undecided parameters **open** using `* [ ]` with sequential numbers. List options underneath each parameter using `* [ ]`, noting recommendations and remarks inline. AI must never check `[x]` on its own to mark a parameter decided.

```markdown
## Parameters

* [ ] 1. Description of parameter 1
  * [ ] Option A: Description of Option A (Recommended: reason)
  * [ ] Option B: Description of Option B (Note: caveats or drawbacks, if any)
  * [ ] Option C: Description of Option C (Note: caveats or drawbacks, if any)
* [ ] 2. Description of parameter 2
  * [ ] Option A: ...
```

When a human makes a decision, mark both the parameter line and the chosen option with `[x]`, and summarize the decided value on the parameter line. Leave unchosen options as `[ ]` to preserve discussion history.

```markdown
* [x] 1. Parameter 1: Option A (summary of decided value)
  * [x] Option A: Description of Option A (Recommended: reason)
  * [ ] Option B: Description of Option B (Note: ...)
```

- Number parameters starting from 1 within the `## Parameters` section.
- Mark one option as `(Recommended: reason)` and add `(Note: ...)` to other options as needed.
- Reference parameters by number (e.g., `1.`) in comments. Across issues, combine with the Issue ID (e.g., `ISS-0005-CHORE#1`).
- Decisions are made by humans. AI only presents options and recommendations.

## 5. Deciding Parameters

- Parameter decisions belong to humans.
- Only mark a parameter line and chosen option `[x]` after an explicit human decision.
- Keep decided parameters in `## Parameters`. Do not create a separate decisions section.
- AI must never mark a new parameter as decided.

## 6. Creation / Update Procedure

1. Enumerate target issues from the human's instruction.
2. Cross-check against existing files in `docs/issues/` to identify gaps.
3. Create (or update the body of) the GitHub Issue.
4. Add (or update) the pre-issue.
5. Regenerate the roadmap with `ai-ddd roadmap --write --target .`.
6. Verify with `ai-ddd roadmap --check --target .`.
7. Record in a `chore` commit.

## 7. Prohibitions

- Narrowing a human instruction on AI's own judgment.
- Omitting an instructed pre-issue on the grounds of being "unagreed".
- Checking `[x]` on parameters without human approval.
- Leaving only a GitHub comment without updating the Issue body.
- Inventing a decided value for a parameter.

## 8. HOOTL AI Sub-Issues (`origin: ai-sub-issue`)

- Top-level issues and parent EPIC/release goals remain human-created. Future ideas stay as GitHub Issues only until prioritized.
- Under a human-agreed parent goal, HOOTL may create active child pre-issues (`1 Issue = 1 Requirement = 1 Change`) with optional front-matter fields:
  - `origin: ai-sub-issue`
  - `parent: ISS-<NNNN>-<TYPE>` (must trace without cycles to a human-agreed ancestor)
  - `delegated_at: YYYY-MM-DD`
  - `agreed:` **must be empty** (`agreed` is reserved strictly for human agreement; non-empty `agreed` fails `[Misrepresented Human Agreement]`; roadmap renders `delegated:<date>`).
- `[Undecided Parameters]` remains enforced on `status: ready` AI Sub-Issues; settle non-blocking external details via `ISS-0058` provisional defaults/TODOs.
- Before creating a Sub-Issue, run `node bin/ai-ddd.js loop sub-issue-check --run-id <id> --parent <ISS-...> --title "<text>"` to check sibling deduplication (normalized exact match / Jaccard >= 0.75) and per-parent / per-loop caps.
- Observe intake, active work, completion, blocked items, and exceptions via `node bin/ai-ddd.js roadmap --flow [--run-id <id>]`.

## 9. References

- `openspec/specs/issue-roadmap/spec.md`: machine verification of ID, status, category, and roadmap
- `AGENTS.md` / `CLAUDE.md`: agent routing and Git workflow
- `docs/roadmap.md` / `docs/roadmap.ja.md`: generated roadmap
