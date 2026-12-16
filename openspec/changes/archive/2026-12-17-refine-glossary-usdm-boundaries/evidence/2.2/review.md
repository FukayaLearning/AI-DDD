# Semantic Review: Task 2.2

## Review Scope
- `docs/glossary.md` (lines 16-44)
- `docs/glossary.ja.md` (lines 18-46)

## Checklist

1. **USDM Request != OpenSpec Requirement**: PASS
   - Both the mapping table and the `Requirement` definition explicitly state that USDM request elements are reconstructed into OpenSpec `### Requirement:` blocks in AI-DDD, and that this is a representation mapping rather than synonymy with USDM's Request.
   - The note below the mapping table explicitly states: `USDM's Request is not identical to OpenSpec's Requirement` / `USDM の「要求」≠ OpenSpec の Requirement`.

2. **USDM Specification != Scenario**: PASS
   - `#### Scenario:` was removed from `Specification`'s AI-DDD representation cell; `Specification` is scoped to normative SHALL/MUST behavior, conditions, and constraints in `spec.md` (with internal specs in `design.md`).
   - `Scenario` is separated into its own row in the mapping table as an acceptance/verification example (`#### Scenario:` with GIVEN/WHEN/THEN) outside USDM, and both `Specification` and `Scenario` definitions reinforce this distinction.

3. **Non-assertive IPA reference framing**: PASS
   - The column header uses `General Requirements Engineering (e.g., IPA, Reference)` / `一般的な要求工学（IPA 等）の概念（参考）` without asserting strict equivalence to specific IPA source documents.
   - The table note clarifies that the mapping is for representation reference only, not strict equivalence or 1-to-1 correspondence.

4. **USDM structural elements**: PASS
   - `USDM` states that it structures Requests, Reasons, Explanations, and Specifications using request hierarchies, specification groups, categories, and labels, while clearly separating GIVEN/WHEN/THEN and SHALL/MUST as OpenSpec syntax adopted by AI-DDD.

5. **Issue scope including non-request issues**: PASS
   - `Issue` is defined as an AI-DDD operational unit (outside USDM's elements) for managing requests, observed defects, quality improvements, documentation work, or other change needs, matching the repository's `BUG`/`QUAL`/`DOC`/`LOC`/`ARCH`/`TOOL` issue categories.
