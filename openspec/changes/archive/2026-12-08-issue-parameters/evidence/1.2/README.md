# Evidence: Task 1.2

- Task: 1.2 [verify] Review the updated issue-rules document for consistent headings, parameter format, and prohibitions.
- Commit: 24b0117
- Files:
  - `docs/issue-rules.md`
- Command: `grep -n '未決\|決定事項' docs/issue-rules.md`, heading review
- Result: PASS (see `review.md`)
- Viewpoints:
  - The document defines `## パラメーター` as the single section for issue variable elements.
  - Undecided parameters keep `* [ ]` and numbered options; decided parameters use `* [x]` with the chosen value and keep the selected option marked.
  - The rules state that AI must not mark a parameter decided without a human decision and must not create a separate decision section.
  - No legacy section names remain in the document.
