# Proposal

Issue: ISS-0060-FEATURE

## Why

In HOOTL autonomous operation, AI must create Sub-Issues for discovered defects and follow-up work strictly under a human-agreed parent goal without misrepresenting AI activation as human agreement, bypassing `[Undecided Parameters]`, creating duplicate tickets, or triggering runaway issue chains.

## What Changes

- Extend `src/roadmap.js` with optional `origin` (`human` | `ai-sub-issue`), `parent`, and `delegated_at` front-matter parsing and validation (`[Invalid Origin]`, `[Misrepresented Human Agreement]`, `[Invalid Delegated Date]`, `[Invalid Parent Issue]`, `[Parent Cycle]`), rendering `delegated:<date>` in the `Agreed` column for AI Sub-Issues while keeping `[Undecided Parameters]` strict on `status: ready`.
- Add `checkSubIssueCreation` (parent check, sibling title deduplication via normalized match / Jaccard >= 0.75, per-parent & per-loop caps with escalation) and `buildIssueFlowReport` (human vs AI counts by status, parent groups, exceptions/blocked items, links) to `src/roadmap.js`.
- Add `ai-ddd roadmap --flow [--run-id <id>]` and `ai-ddd loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text>` in `src/cli.js`.
- Update `docs/issue-rules.md` (+ stamped `.ja.md`) and `skills/loop-hootl/SKILL.md` (synced to root and all 4 examples).
- Extend `tests/roadmap.test.mjs` and `tests/loop.test.mjs` and record verification evidence.

## Capabilities

### Modified Capabilities

- `issue-roadmap`: Optional AI Sub-Issue provenance (`origin`, `parent`, `delegated_at`), delegated roadmap rendering, strict `[Undecided Parameters]` retention, deduplication/rate limits, and issue-flow report.
- `loop-engineering`: `ai-ddd loop sub-issue-check` guardrail and HOOTL skill documentation for delegated Sub-Issue intake.

## Impact

- Modified modules: `src/roadmap.js`, `src/cli.js`, `docs/issue-rules.md` (+ `.ja.md`), `skills/loop-hootl/SKILL.md` (root + 4 examples), `tests/roadmap.test.mjs`, `tests/loop.test.mjs`.
- Backward-compatible: existing human pre-issues without `origin`/`parent`/`delegated_at` behave identically.
