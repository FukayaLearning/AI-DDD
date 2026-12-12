# Semantic Review: Task 2.2

## Review Scope
- `docs/glossary.md` (lines 16-43)
- `docs/glossary.ja.md` (lines 18-45)

## Checklist

1. **Separation of USDM and OpenSpec notation**: PASS
   - `USDM` is defined accurately as Yoshio Shimizu's hierarchical requirement specification method (Requests, Reasons, Explanations, Specifications).
   - Both English and Japanese glossaries explicitly state that GIVEN/WHEN/THEN and SHALL/MUST are not inherent USDM syntax, and that AI-DDD adopts OpenSpec (`### Requirement:` + SHALL/MUST + `#### Scenario:`) as its concrete notation.

2. **IPA 3-layer vs USDM 2-layer mapping**: PASS
   - A dedicated mapping table (`Layer` / `層`) precedes the `Term ID` table in `Platform Meta Terms`.
   - It maps IPA (`Request` -> `Requirement` -> `External specification` -> `Design`) alongside USDM (`Upper-level Request` -> `Refined Request` -> `Specification` -> `Outside USDM`) and concrete AI-DDD artifacts (`docs/issues/ISS-*.md`, `spec.md`, `design.md`).
   - First column header is `Layer` / `層` (not `Term ID`), so `src/glossary.js` does not misparse it as term definitions.

3. **Non-circular definitions of Request, Requirement, Specification, Requirement Specification, Scenario, and Design**: PASS
   - `Request`: Unstructured/subjective stakeholder need; origin of an `Issue`.
   - `Issue`: Problem/gap derived from a `Request` and current state.
   - `Requirement`: Agreed "What" contract (`### Requirement:` + SHALL/MUST).
   - `Specification`: Newly added independent `Term ID` defining concrete observable behavior, I/O, conditions, and constraints at testable granularity (external specification; internal specs reside in `design.md`).
   - `Requirement Specification`: Artifact bundling requirements ("What") and external specifications (`openspec/specs/**/spec.md`).
   - `Scenario`: Testable concrete example (`#### Scenario:` with GIVEN/WHEN/THEN) verifying a requirement and specification, distinct from normative SHALL/MUST statements.
   - `Design`: "How" to realize requirements and specifications (`design.md`).

4. **Bilingual parity**: PASS
   - All revised and added definitions in `docs/glossary.ja.md` faithfully match the English master `docs/glossary.md`.
