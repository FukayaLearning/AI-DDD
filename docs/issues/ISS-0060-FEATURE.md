---
id: ISS-0060-FEATURE
status: proposed
category: TOOL
agreed: 2027-01-01
change: hootl-sub-issue-flow
source: https://github.com/FukayaLearning/AI-DDD/issues/60
title: "Define HOOTL Sub-Issue creation and issue-flow tracking"
title_ja: "HOOTLのSub-Issue起票と課題の流れの追跡を定義する"
---

# ISS-0060-FEATURE: Define HOOTL Sub-Issue creation and issue-flow tracking

## Request

Define how HOOTL creates and tracks work: humans or human-AI specification alignment define parent goals and requests; AI automatically creates Sub-Issues for defects and follow-up issues discovered during operation or while resolving a parent issue; humans observe issue intake and consumption rather than reviewing every change.

## Problem

- Current issue rules assume GitHub Issues are opened by humans and pre-issues are registered only by human instruction; HOOTL needs AI-created Sub-Issues with clear provenance and parent links.
- AI-discovered defects and follow-up problems must be attached to a goal or parent issue so they are not untraceable automated work.
- Parent EPIC/release goals, change-level issues, and future considerations must be distinguished without collapsing the `1 Issue = 1 Requirement = 1 Change` rule.
- Humans need a compact view of issue intake and consumption instead of reviewing every individual change.
- Current `issue-roadmap` checks (`ai-ddd roadmap --check`) require `agreed` as `YYYY-MM-DD` and reject `status: ready` issues with unchecked top-level items (`[Undecided Parameters]`); AI-created pre-issues need explicit schema and transition rules so they do not conflict with mechanical checks.
- Automated Sub-Issue creation without deduplication or rate limits risks duplicate tickets or runaway chained issue creation during autonomous loops.

## Expected State

- Parent GitHub Issues represent human requests, EPIC/release goals, or results of human-AI specification alignment using Grill-me and OpenSpec explore-style skills.
- Future considerations remain GitHub Issues until prioritized; they do not automatically become pre-issues or changes.
- AI creates Sub-Issues under a parent for defects or follow-up problems discovered during operation or while resolving the parent; each has a source, provenance, and parent link.
- Active Sub-Issues can be represented by pre-issue files with clear AI provenance and parent information when execution starts; change-level pre-issues remain 1:1 with OpenSpec changes.
- Humans receive a report of issue intake, active work, completed work, blocked items, and exceptions.
- `issue-roadmap` schema and `roadmap --check` rules explicitly define how AI-created pre-issues record delegated activation separately from human `agreed` and handle undecided parameters (connecting to `ISS-0058` provisional defaults).
- Sub-Issue creation enforces deduplication against existing siblings and per-parent / per-loop creation limits that escalate when reached.

## Parameters

* [x] 1. What AI may create automatically: Option A (Sub-Issues only under a human-approved or human-aligned parent; top-level issues stay human-created)
  * [x] Option A: AI creates Sub-Issues only under a human-approved or human-aligned parent; top-level issues remain human-created (Recommended: preserves a clear human-defined goal boundary)
  * [ ] Option B: AI may also create top-level issues for observed operational problems, but human triage is required before execution
  * [ ] Option C: AI creates all issues freely
* [x] 2. How AI-created Sub-Issues are represented in the repository: Option A (active Sub-Issues get pre-issue files with provenance & parent; future ideas stay GitHub-only)
  * [x] Option A: Active Sub-Issues get pre-issue files with provenance and parent information; future ideas stay GitHub-only (Recommended: roadmap reflects actual active work while preserving future discussion)
  * [ ] Option B: AI uses GitHub Sub-Issues only; humans create pre-issue files when promoting work
  * [ ] Option C: AI-created Sub-Issues never receive pre-issue files
* [x] 3. How pre-issue provenance is recorded: Option A (optional `origin` and `parent` front-matter fields, documented in issue rules)
  * [x] Option A: Optional front-matter fields for origin and parent, with source/agreed-date semantics documented in the issue rules (Recommended: keeps roadmap validation and auditability)
  * [ ] Option B: Only the issue body mentions provenance and parent
  * [ ] Option C: No separate provenance metadata
* [x] 4. How `agreed` and status semantics apply to AI-created pre-issues: Option A (keep `agreed` for human agreement, record delegated AI activation separately)
  * [x] Option A: Keep `agreed` for human agreement and record delegated AI activation separately (Recommended: does not misrepresent AI decisions as human agreement)
  * [ ] Option B: Treat the AI activation date as `agreed`
  * [ ] Option C: Exempt AI-created pre-issues from `agreed`
* [x] 5. How parent EPIC/release issues relate to change-level pre-issues: Option A (parent issues are execution/grouping units; child pre-issues remain 1:1 with changes)
  * [x] Option A: Parent issues are execution/grouping units; child pre-issues remain 1:1 with changes (Recommended: preserves `1 Issue = 1 Requirement = 1 Change`)
  * [ ] Option B: An EPIC/release gets one pre-issue covering multiple changes
  * [ ] Option C: No parent relationship is represented in the repository
* [x] 6. Human monitoring report: Option A (issue intake/consumption summary with exceptions and links)
  * [x] Option A: Issue intake/consumption summary with exceptions and links (Recommended: matches the HOOTL observation-only human role)
  * [ ] Option B: Full list of every change and review
  * [ ] Option C: GitHub Issue list only, with no generated report
* [x] 7. Deduplication and rate limits for AI-created Sub-Issues: Option A (check existing sibling Sub-Issues + per-parent/per-loop creation cap with escalation)
  * [x] Option A: Check existing sibling Sub-Issues before creation and enforce a per-parent / per-loop creation cap that escalates when reached (Recommended: prevents duplicate tickets and runaway issue chains)
  * [ ] Option B: Deduplication only without a cap
  * [ ] Option C: No limits
* [x] 8. Handling undecided parameters on AI-created Sub-Issues under `roadmap --check`: Option A (resolve non-blocking external details via `ISS-0058` provisional defaults/TODOs so `ready` has no unchecked top-level parameters)
  * [x] Option A: Resolve non-blocking external details via `ISS-0058` provisional defaults/TODOs so active AI Sub-Issues have no unchecked top-level parameters when entering `ready` (Recommended: keeps `roadmap --check` strict without stalling HOOTL)
  * [ ] Option B: Exempt AI-created Sub-Issues from `[Undecided Parameters]`
  * [ ] Option C: Always keep Sub-Issues with parameters in `hold` until human decision

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/60
- Recommended order: 6 of 6 (AI-driven core track; after #56, #57, #19, #58, #59)
- Depends on: #56, #57, #58, #59
- Related: #18, #20
- Agreed date: 2027-01-01
