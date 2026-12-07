# Evidence: Task 4.2

- Task: 4.2 [verify] Review the concept documents' relative links, translation header, and section structure.
- Commit: PENDING
- Files:
  - `docs/concept.md`
  - `docs/concept.ja.md`
- Command: link existence check, `parseTranslationHeader` / `computeFileSha256` comparison, section count
- Result: PASS (see `review.md`)
- Viewpoints:
  - Both documents have 9 sections with matching numbering.
  - The Japanese file starts with `ai-ddd-translation: source=concept.md ... locale=ja` and its SHA-256 matches the current English master.
  - Every relative link in both files resolves to an existing file.
