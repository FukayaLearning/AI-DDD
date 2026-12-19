---
id: ISS-0007-CHORE
status: ready
category: DOC
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/7
title: Add basic design artifacts (system spec, API, screens, data models, tables, external interfaces)
title_ja: 基本設計成果物（システム仕様書・API・画面・データモデル・テーブル・外部IF）を追加する
---

# ISS-0007-CHORE: Add basic design artifacts

## Request

Requirement specifications (USDM) alone do not let a third party understand this system's specification. As essential basic design deliverables, we want human-readable design documents.

## Target Artifacts

- System specification (explaining this system's specification to a third party)
- API specification (standard format such as OpenAPI)
- Screen specification (with a standardized notation)
- Conceptual data model / Logical data model / Physical data model
- Table design document
- External interface specification

## Issue

None of these exist yet. The current `schemas/ddd-driven/` schema has 5 artifact stages — `proposal / specs / design / test-plan / tasks` — and `design.md` is confined to technical design for tactical DDD, 4-layer architecture, and C1 governance, with no human-oriented basic design documents.

## Design Policy Discussion: Upfront Authoring vs. Post-Implementation Generation

Some artifacts are finalized during implementation (screen specifications, API specifications), but not all. Each artifact needs to be decided separately.

| Artifact | Generate from implementation | Author upfront | Source if generated |
| :-- | :-- | :-- | :-- |
| Screen specification | Promising | - | `presentation/views/` + `presentation/i18n/` |
| API specification | Promising | - | `presentation/controllers/` |
| Conceptual data model | Unsuitable | Primary | Derived solely from domain terms and aggregate boundaries; implementation-independent |
| Logical data model | Mixed | Mixed | Aggregate/VO definitions in `domain/` |
| Physical data model / Table design document | Promising | - | `infrastructure/mappers/` + `drivers/` |
| External interface specification | Promising | Supplementary | `application/ports/` + `infrastructure/gateways/` |
| System specification | Unsuitable | Primary | Reorganization of requests, requirements, and specifications (USDM) |

## Parameters

* [ ] 1. Decide generated vs. upfront for each row in the table above
  * [ ] Option A: Author all artifacts upfront (Note: Strained for artifacts that are finalized during implementation)
  * [ ] Option B: Generate all artifacts after implementation (Note: Conceptual model and system specification get pulled toward implementation details)
  * [ ] Option C: Hybrid (conceptual data model and system specification upfront; API, screen, physical/table, and external IF generated post-implementation; logical data model at design time + post-implementation verification) (Recommended: Artifacts finalized in code are generated from verified implementations, while conceptual/system specs can be written upfront)
* [ ] 2. If generated, at which stage to run generation (at archive time or via an explicit command)
  * [ ] Option A: Auto-generate at archive time (Note: Makes archive heavier and harder to review generated output)
  * [ ] Option B: Generate via an explicit command and check freshness in CI (Recommended: Authors can review generated output, and CI catches staleness)
  * [ ] Option C: Always generate in CI (Note: Increases CI time and obscures generation intent)
* [ ] 3. Standard notation for screen specifications (existing standard vs. custom tabular format)
  * [ ] Option A: Follow an existing standard (Note: Weak machine-readable standards, making traceability to source harder)
  * [ ] Option B: Define a custom tabular format (Screen ID, Purpose, Displayed Items, Actions, States, Errors, Locale) (Recommended: Diffable and highly reproducible)
  * [ ] Option C: Record with screenshots (Note: Not diffable and prone to going stale)
* [ ] 4. Whether to treat generated artifacts as persistent documents (e.g., `docs/design/`) subject to staleness checks
  * [ ] Option A: Rely on human review only (Note: Things can be missed)
  * [ ] Option B: Check regeneration diff for generated artifacts and referential integrity for handwritten ones (Recommended: Generated artifacts can be checked deterministically while leaving meaning to humans)
  * [ ] Option C: Check semantics with an LLM (Note: Non-deterministic and hurts reproducibility)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/7
- Agreed date: 2026-11-30
