# Review: Task 1.3

## Scope

- Target files: `docs/concept.md`, `docs/concept.ja.md`
- Reference: GitHub Issue #6 (`ISS-0006-CHORE`), `docs/issues/ISS-0006-CHORE.md`, `docs/glossary.md`, `docs/issue-rules.md`

## Viewpoints

1. **Required topics**: the six topics from Issue #6 are covered.
2. **Design rationale**: the document explains why five stages, why 100% C1 coverage, and why human review is concentrated after archive.
3. **Parameter 1**: README=How, concept=Why, with a README link.
4. **Parameter 2**: the primary reader is a software engineer/evaluator.
5. **Parameter 3**: examples are summarized in one section and delegated to each example.
6. **Bilingual structure**: English master and Japanese sibling share the same sections and the Japanese file has a translation header.

## Expected

- Sections cover: primary purpose, layers (Request > Issue > Requirement Specification > Design), issue IDs and roadmap, human review at the archive PR, rejection principle, and prototype-driven specification.
- The document explains the five-stage schema and the 100% C1 coverage rationale.
- It states README=How and concept=Why and links to `../README.md`.
- It addresses software engineers/evaluators and avoids a feature-list tone.
- It has one examples section with links to each example's `AGENTS.md` and `docs/domain/ubiquitous-language.md`.
- `docs/concept.ja.md` has the same section structure and starts with `ai-ddd-translation: source=concept.md ... locale=ja`.

## Actual

- All six required topics are present as sections 1〜6.
- Section 2 includes "Why five stages?" and section 7 explains "Why 100% C1 Coverage?".
- The introduction states README=How, concept=Why and links to `../README.md`; section 9 reiterates the role split.
- The document explains design decisions and trade-offs rather than usage steps.
- Section 8 lists the four examples with links to `AGENTS.md` and the UL, and does not include implementation details.
- The Japanese file mirrors sections 1〜9 and has the stamped translation header.

## Verdict

PASS. The concept document satisfies Issue #6's required topics and parameters 1〜3, explains the design rationale for the five stages and C1 coverage, and keeps examples delegated.
