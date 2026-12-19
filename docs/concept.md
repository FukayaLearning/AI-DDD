# The AI-DDD Concept

> This document explains **why** AI-DDD is designed the way it is. For **how** to use it, see the [README](../README.md). For term definitions, see the [glossary](glossary.md).

## 1. Primary Purpose: Reduce Human Review Cost

AI-DDD is not designed to maximize AI throughput. Its primary purpose is to reduce the cost and uncertainty of human review. AI can generate artifacts quickly, but if a human must supervise every intermediate step, the speed advantage disappears and the review burden grows.

The design consequence is that every artifact is shaped so a human can review a single pull request after the change is archived, instead of approving each AI action along the way. Proposals, specifications, designs, tests, and evidence exist to make that one review point small, concrete, and reproducible.

## 2. Layers: Request > Issue > Requirement Specification > Design

AI-DDD separates four layers. Each layer answers a different question, and mixing them is a common source of rework.

```text
Request (why do we want this?)
  -> Issue (what problem blocks us?)
    -> Requirement Specification (what observable behavior must hold?)
      -> Design (how do we realize it?)
```

- **Request (要求)**: a human's "I want ..." statement. It is the origin of the work and is not yet a commitment.
- **Issue (課題)**: the current problem or gap derived from the request. It is discussed before work starts and recorded once a human agrees to start.
- **Requirement Specification (要件・仕様)**: the observable behavior contract derived from the issue. It is written as requirements and scenarios with SHALL/MUST statements.
- **Design (設計)**: how the requirement is realized: architecture, module layout, technical decisions, and trade-offs.

### Why five stages?

The `ddd-driven` schema uses five stages: proposal, specs, design, test-plan, and tasks. Each stage answers a review question that cannot be answered well by the previous one:

1. **Proposal**: Why are we doing this, and what changes?
2. **Specs**: What observable behavior must hold?
3. **Design**: How will we realize it, and what alternatives were rejected?
4. **Test plan**: How will we know it works, including abnormal paths?
5. **Tasks**: What is the smallest sequence of verifiable steps?

Collapsing stages hides decisions inside code or chat. Keeping them separate gives the human reviewer a stable surface to challenge each decision before implementation.

## 3. Issue IDs and the Roadmap

GitHub Issues are the place for pre-decision ideas and discussion. Once a human explicitly says to start, the issue is recorded in the repository as `docs/issues/ISS-<NNNN>-<TYPE>.md`, where `NNNN` is the GitHub Issue number and `TYPE` is `CHORE`, `FEATURE`, or `HOTFIX`. The commit that adds that file is the durable agreement record; the GitHub Issue remains supplementary because it can be edited or deleted.

`docs/roadmap.md` and `docs/roadmap.ja.md` are generated from `docs/issues/`. They are views, not hand-edited ledgers, so parallel branches do not conflict on a shared status table. The full workflow is defined in [issue rules](issue-rules.md).

## 4. Human Review at the Archive PR

The workflow is **propose -> apply -> archive**. Human review is concentrated at the pull request that follows archive, not spread across every AI step. Merging that pull request into the base branch is the agreement gate.

This placement matters. During propose and apply, the AI can iterate freely and produce evidence. The human sees a complete change with its specifications, design, tests, and verification evidence at once. The AI does not merge the pull request; the human owns the decision.

## 5. The Rejection Principle: Move Forward, Do Not Cancel

When review finds a problem, the response is not to cancel the completed change or rewrite history. The finding is recorded, and the fix proceeds as a follow-up change and a follow-up pull request. This keeps the review loop small and preserves the evidence of what was agreed and what was learned.

## 6. Prototype-Driven Specification

AI-DDD prefers a verified prototype over a speculative document. Build a working, tested implementation first; then derive the specification from the observed behavior. This costs more upfront, but it structurally removes the gap between the idea and what the software actually does. The specification becomes a description of reality rather than a guess.

## 7. Why 100% C1 Coverage?

Coverage is a review-cost instrument, not a score. If a branch cannot be reached by a test, a human reviewer cannot tell whether the behavior is intentional or accidental. AI-DDD therefore requires 100% C1 branch coverage outside explicitly centralized exclusions, forbids inline coverage suppression, and keeps `infrastructure/drivers/` branchless so that raw I/O stays small and testable. The goal is to make the code reviewable, not to chase a metric.

## 8. Examples as Evidence

The four reference implementations under `examples/` demonstrate the model in TypeScript, Python, Go, and Rust. They are evidence that the workflow produces working software, not the subject of this document. Details live with each example:

- [TypeScript example](../examples/typescript/AGENTS.md) ([ubiquitous language](../examples/typescript/docs/domain/ubiquitous-language.md))
- [Python example](../examples/python/AGENTS.md) ([ubiquitous language](../examples/python/docs/domain/ubiquitous-language.md))
- [Go example](../examples/go/AGENTS.md) ([ubiquitous language](../examples/go/docs/domain/ubiquitous-language.md))
- [Rust example](../examples/rust/AGENTS.md) ([ubiquitous language](../examples/rust/docs/domain/ubiquitous-language.md))

## 9. What This Document Is Not

- It is not a feature list; that is the [README](../README.md).
- It is not an agent constraint list; that is the [ddd-workflow skill](../skills/ddd-workflow/SKILL.md).
- It is not a term dictionary; that is the [glossary](glossary.md).
- It is not a workflow rulebook; that is [issue rules](issue-rules.md) and the OpenSpec specifications.
