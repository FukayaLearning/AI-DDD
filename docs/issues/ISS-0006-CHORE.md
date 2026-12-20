---
id: ISS-0006-CHORE
status: done
category: DOC
agreed: 2026-11-30
change: document-concept
source: https://github.com/FukayaLearning/AI-DDD/issues/6
title: Document the AI-DDD concept in docs/concept.md
title_ja: AI-DDD のコンセプトを docs/concept.md にまとめる
---

# ISS-0006-CHORE: Document the AI-DDD concept in docs/concept.md

## Request

We want a document that clearly explains the AI-DDD approach to software engineers. A feature list in the README alone does not convey the design philosophy.

## Issue

The design philosophy (why 5 stages, why C1 100%, why human review is consolidated after archive) is scattered across feature descriptions in `README.md` and constraint lists in `skills/ddd-workflow/SKILL.md`, making the intent hard to follow.

## Expected State

In `docs/concept.md` (English base) and `docs/concept.ja.md` (Japanese sibling), cover at least the following:

1. **Primary goal**: Reducing human review cost — not merely speeding up AI — is the primary goal
2. **Layer separation**: Distinguish Request > Issue > Requirement & Specification > Design, flowing top-down from higher to lower layers
3. **Issue IDs and roadmap**: Separate responsibilities so GitHub Issues hold pre-agreement ideas while agreed items are assigned Issue IDs and managed in the repository
4. **Position of human review**: Consolidate review into a single pull request after apply -> archive completes, using the merge into the base branch as the agreement gate
5. **Forward-only rework principle**: Never undo work; move forward with follow-up changes and fix pull requests
6. **Prototype-driven**: Generate specifications from verified working artifacts to structurally eliminate divergence from the idea, even at higher upfront cost

## Parameters

* [x] 1. Role split between `README.md` and `docs/concept.md`: README=How, concept=Why, linking from README to concept (Option A)
  * [x] Option A: README=How, concept=Why, linking from README to concept (Recommended: README is the entry point, while concept helps evaluators judge the validity of the method)
  * [ ] Option B: Merge into README (Note: Document becomes bloated and mixes evaluator and user concerns)
  * [ ] Option C: Separate standalone site (Note: Managed outside the repository and prone to going stale)
* [x] 2. Target audience: Primary audience is evaluators (software engineers) (Option A)
  * [x] Option A: Primary audience is evaluators (software engineers) (Recommended: Matches the request to "clearly explain to software engineers")
  * [ ] Option B: Primary audience is new users (Note: Tends to overlap with README)
  * [ ] Option C: Primary audience is maintainers (Note: Tends to overlap with AGENTS/skills)
* [x] 3. Explanation of `examples/*`: Keep it to one section as empirical evidence and delegate details to `examples/*/README` (Option A)
  * [x] Option A: Keep it to one section as empirical evidence and delegate details to `examples/*/README` (Recommended: Keeps the document focused and reduces the need to chase code staleness)
  * [ ] Option B: Include full implementation details for all 4 languages (Note: Document becomes bloated and must keep up with code changes)
  * [ ] Option C: Omit them (Note: Fails to show empirical evidence of the method)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/6
- Agreed date: 2026-11-30
