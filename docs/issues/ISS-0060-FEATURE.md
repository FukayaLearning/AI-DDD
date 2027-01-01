---
id: ISS-0060-FEATURE
status: hold
category: TOOL
agreed: 2027-01-01
change:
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

## Expected State

- Parent GitHub Issues represent human requests, EPIC/release goals, or results of human-AI specification alignment using Grill-me and OpenSpec explore-style skills.
- Future considerations remain GitHub Issues until prioritized; they do not automatically become pre-issues or changes.
- AI creates Sub-Issues under a parent for defects or follow-up problems discovered during operation or while resolving the parent; each has a source, provenance, and parent link.
- Active Sub-Issues can be represented by pre-issue files with clear AI provenance and parent information when execution starts; change-level pre-issues remain 1:1 with OpenSpec changes.
- Humans receive a report of issue intake, active work, completed work, blocked items, and exceptions.

## Parameters

* [ ] 1. What AI may create automatically
  * [ ] Option A: AI creates Sub-Issues only under a human-approved or human-aligned parent; top-level issues remain human-created (Recommended: preserves a clear human-defined goal boundary)
  * [ ] Option B: AI may also create top-level issues for observed operational problems, but human triage is required before execution
  * [ ] Option C: AI creates all issues freely
* [ ] 2. How AI-created Sub-Issues are represented in the repository
  * [ ] Option A: Active Sub-Issues get pre-issue files with provenance and parent information; future ideas stay GitHub-only (Recommended: roadmap reflects actual active work while preserving future discussion)
  * [ ] Option B: AI uses GitHub Sub-Issues only; humans create pre-issue files when promoting work
  * [ ] Option C: AI-created Sub-Issues never receive pre-issue files
* [ ] 3. How pre-issue provenance is recorded
  * [ ] Option A: Optional front-matter fields for origin and parent, with source/agreed-date semantics documented in the issue rules (Recommended: keeps roadmap validation and auditability)
  * [ ] Option B: Only the issue body mentions provenance and parent
  * [ ] Option C: No separate provenance metadata
* [ ] 4. How `agreed` and status semantics apply to AI-created pre-issues
  * [ ] Option A: Keep `agreed` for human agreement and record delegated AI activation separately (Recommended: does not misrepresent AI decisions as human agreement)
  * [ ] Option B: Treat the AI activation date as `agreed`
  * [ ] Option C: Exempt AI-created pre-issues from `agreed`
* [ ] 5. How parent EPIC/release issues relate to change-level pre-issues
  * [ ] Option A: Parent issues are execution/grouping units; child pre-issues remain 1:1 with changes (Recommended: preserves `1 Issue = 1 Requirement = 1 Change`)
  * [ ] Option B: An EPIC/release gets one pre-issue covering multiple changes
  * [ ] Option C: No parent relationship is represented in the repository
* [ ] 6. Human monitoring report
  * [ ] Option A: Issue intake/consumption summary with exceptions and links (Recommended: matches the HOOTL observation-only human role)
  * [ ] Option B: Full list of every change and review
  * [ ] Option C: GitHub Issue list only, with no generated report

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/60
- Recommended order: 5 of 5
- Depends on: #56, #57, #59
- Related: #58
- Agreed date: 2027-01-01
