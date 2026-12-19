---
id: ISS-0005-CHORE
status: done
category: DOC
agreed: 2026-11-30
change: project-glossary
source: https://github.com/FukayaLearning/AI-DDD/issues/5
title: Project glossary at docs/glossary.md
title_ja: ルート docs/glossary.md にプロジェクト用語集を新設する
---

# ISS-0005-CHORE: Project glossary at docs/glossary.md

## Request

We want a single place to look up project-specific terminology (such as USDM) so we do not have to repeat the same terminology clarification back-and-forth in conversations with AI.

## Issue

- The notation used in the root `openspec/specs/**/spec.md` — `### Requirement: REQ-...` + `#### Scenario:` GIVEN/WHEN/THEN + SHALL/MUST — is called USDM in conversation, but it is not defined anywhere in the repository.
- There is no glossary directly under `docs/`.
- `examples/*/docs/domain/ubiquitous-language.md` is a domain glossary inside a Bounded Context, separate from where project meta terms like USDM belong. The relationship between these two layers is not stated explicitly.

## Expected State

- Create `docs/glossary.md` (English base) and `docs/glossary.ja.md` (Japanese sibling).
- Explicitly state that two layers exist — the platform meta vocabulary layer (specific to this repository) and the BC domain vocabulary layer (`docs/domain/ubiquitous-language.md`) — and define what belongs in each.
- Include at least USDM and the four layer terms: Request / Issue / Requirement & Specification / Design.

## Parameters

Decided by a human in the body of GitHub Issue #5.

* [x] 1. Scope of entries: Organize into sections for meta terms + DDD tactical terms + tool names, excluding domain proper nouns (Option C)
* [x] 2. Avoiding duplication with `docs/domain/ubiquitous-language.md`: Do not put domain terms in the glossary; treat UL as the single source of truth for BC domain terms (Option A)
* [x] 3. Staleness checks for terms: Mechanically check only referential integrity of links, term IDs, required terms, and translation hashes, leaving semantic validity to human review (Option B)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/5
- Agreed date: 2026-11-30
