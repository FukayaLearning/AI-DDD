# Evidence: Task 2.3

- Task: 2.3 [verify] Review that every pre-issue migrated without losing content and uses the parameter format.
- Commit: 4cf07ae
- Files:
  - `docs/issues/ISS-*.md`
- Command: `grep -rn '^## 未決\|^## 決定事項' docs/issues`, `git diff` review
- Result: PASS (see `review.md`)
- Viewpoints:
  - All pre-issues use `## パラメーター` and no legacy headings remain.
  - Options, recommendations, notes, and `[x]` states are preserved.
  - Decision sections were merged into the parameter list and renumbered where needed.
  - `ISS-0022-FEATURE` uses parameter wording in its title, `title_ja`, and body.
