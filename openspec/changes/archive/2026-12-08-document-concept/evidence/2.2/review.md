# Review: Task 2.2

## Scope

- Target files: `README.md`, `docs/concept.md`, `docs/concept.ja.md`
- Reference: Issue #6 parameter 1 (README=How, concept=Why)

## Viewpoints

1. **README entry**: the README links to the concept documents.
2. **Role split**: README=How and concept=Why is explicit.
3. **No duplication**: the concept does not repeat the README feature list.
4. **Bidirectional reference**: the concept links back to the README.
5. **Link integrity**: the referenced files exist.

## Expected

- `README.md` links to `docs/concept.md` and `docs/concept.ja.md` from the introduction and the repository layout.
- Both documents state that README covers How and concept covers Why.
- The concept's "What This Document Is Not" section delegates the feature list to the README.
- `docs/concept.md` and `docs/concept.ja.md` exist.

## Actual

- The README introduction and repository layout both link to the concept documents.
- The README says "The README covers How; the concept covers Why"; the concept introduction and section 9 repeat the same split.
- The concept delegates the feature list, agent constraints, glossary, and workflow rules to their respective documents.
- Both concept files exist and the links resolve.

## Verdict

PASS. README and concept have a clear How/Why split, bidirectional links, and no duplicated feature content.
