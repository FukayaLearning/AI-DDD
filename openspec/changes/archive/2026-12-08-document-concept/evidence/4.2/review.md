# Review: Task 4.2

## Scope

- Target files: `docs/concept.md`, `docs/concept.ja.md`
- Reference: `openspec/specs/localization/spec.md`, `docs/glossary.ja.md` (same translation-header convention)

## Viewpoints

1. **Section parity**: English and Japanese versions have the same section structure.
2. **Translation header**: `source`, `locale`, and `sha256` are present and current.
3. **Link integrity**: every relative link resolves.
4. **No external dependency**: the document does not require network access to verify.

## Expected

- `docs/concept.md` and `docs/concept.ja.md` both have 9 `##` sections with the same numbering.
- `docs/concept.ja.md` starts with `<!-- ai-ddd-translation: source=concept.md sha256=<64hex> locale=ja -->`.
- The header SHA-256 equals the current `docs/concept.md` content hash.
- Every relative link in both files resolves to an existing file.

## Actual

- Both files have 9 sections with matching numbering (1〜9).
- The Japanese header is `source=concept.md`, `locale=ja`, and its SHA-256 matches the current English master.
- The link existence check found no missing targets.
- The verification uses local files only; no external URL is fetched.

## Verdict

PASS. The concept documents are structurally aligned, the translation header is current, and all relative links resolve.
