---
id: ISS-0012-CHORE
status: ready
category: ARCH
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/12
title: Document the conversion procedure from requirements to requirements/specs and design for reproducibility
title_ja: 要求から要件・仕様、設計への変換手順を明文化し、再現性を担保する
---

# ISS-0012-CHORE: Document the conversion procedure from requirements to requirements/specs and design for reproducibility

## Request

We want to trace, in a human-reproducible way, how requirement specifications (written in USDM) are converted through DDD into implementation.

## Issue

- There is no mechanism to distinguish the layers Request > Issue > Requirement & Specification > Design. Conversations proceed while mixing request-level and implementation-level topics.
- The conversion from Request to Requirement & Specification (`### Requirement: REQ-...`) is implicit, and who decided what and why is not recorded.
- There is no settled place for detailed design. The current `design.md` is confined to technical design for tactical DDD, 4-layer architecture, and C1 governance, leaving a gap (detailed design) between requirements and implementation.
- Because conversion depends on AI interpretation, there is no guarantee that another environment or another AI will produce the same artifacts.

## Expected State

- Document inputs, outputs, conversion rules, and human check points for each of the 4 layers.
- Turn conversion rules into checks that fail mechanically (in the lineage of `ai-ddd verify` / `trace --check` / `[verify]` task evidence).
- Decide whether to create detailed design as a new artifact or extend `design.md` with a section.

## Related Decided Policies

- Builds on the Issue ID system of `ISS-0010-FEATURE` and the glossary of `ISS-0005-CHORE`.
- Not maintaining multilingual siblings implies AI dependency and hurts reproducibility (`ISS-0011-CHORE`).

## Parameters

* [ ] 1. Definition of detailed design: What to write and what not to write (boundary with current `design.md`)
  * [ ] Option A: Add a "Detailed Design" section to `design.md` (Recommended: Keeps review points down without adding a new artifact)
  * [ ] Option B: Add as a new artifact (Note: Increases artifact graph complexity and review points)
  * [ ] Option C: Place as persistent documents under `docs/design/detail/` (Note: Detaches traceability from the change and tends to go stale)
* [ ] 2. Can Request -> Requirement & Specification conversion be made deterministic with templates, and what residual requires human judgment?
  * [ ] Option A: Fully templatize it (Note: Interpretation and splitting of requests cannot be fully deterministic)
  * [ ] Option B: Fix the structure with templates and explicitly record interpretation/splitting residuals in proposal/specs (Recommended: Records residuals transparently instead of hiding them)
  * [ ] Option C: Leave it to AI (Note: Loses reproducibility)
* [ ] 3. Where in the conversion chain to place the conceptual data model (connects to `ISS-0007-CHORE`)
  * [ ] Option A: Immediately after requirements/specs, before design (Recommended: Guides design independently of implementation)
  * [ ] Option B: Make it part of design (Note: Conceptual model gets pulled toward design conveniences)
  * [ ] Option C: Place it after implementation (Note: Becomes implementation-dependent and loses the purpose of a conceptual model)
* [ ] 4. As conversion evidence, at what point and what should be recorded as human-verified?
  * [ ] Option A: Obtain human approval at each stage (Note: Adds approval gates and increases review load)
  * [ ] Option B: Human verifies at the single archive PR while AI conversion rationale is recorded in the artifacts (Recommended: Aligns with the single agreement gate policy while preserving conversion rationale)
  * [ ] Option C: Rely on mechanical checks only (Note: Cannot verify semantic validity)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/12
- Agreed date: 2026-11-30
