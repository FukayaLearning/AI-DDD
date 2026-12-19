# Review: Task 2.3

## Scope

- Target files: `docs/issues/ISS-*.md` (19 pre-issues)
- Reference: `docs/issue-rules.md` §4/§5, `openspec/changes/issue-parameters/design.md`

## Viewpoints

1. **Heading coverage**: every pre-issue has `## パラメーター` and no legacy headings.
2. **Content preservation**: options, recommendations, notes, and checked states are unchanged except for the heading and numbering.
3. **Decision merge**: `ISS-0005-CHORE` and `ISS-0010-FEATURE` merged their decision sections into numbered parameters.
4. **Renumbering**: `ISS-0015-FEATURE` gained numbers for its decided parameters.
5. **Wording**: `ISS-0022-FEATURE` no longer uses the legacy term in its title or body.

## Expected

- `grep -rn '^## 未決\|^## 決定事項' docs/issues` returns no matches.
- Each of the 19 pre-issues has a `## パラメーター` section.
- The diff changes headings, numbering, and wording only; no requirement/issue content is lost.
- `ISS-0005-CHORE` has three numbered decided parameters.
- `ISS-0010-FEATURE` has one `## パラメーター` section with 18 numbered decided parameters.
- `ISS-0015-FEATURE` has three numbered decided parameters.
- `ISS-0022-FEATURE` title, `title_ja`, H1, requirement, issue, expected outcome, and parameter text use parameter wording.

## Actual

- The legacy-heading grep returns no matches.
- 19 pre-issues have `## パラメーター`.
- The diff shows heading renames, decision-section merges, numbering additions, and wording updates; option text, recommendations, notes, and checked states remain.
- `ISS-0005-CHORE` has parameters 1〜3 with the chosen options.
- `ISS-0010-FEATURE` has one parameter section with 18 numbered items; the former decision section and the three former open items were merged without loss.
- `ISS-0015-FEATURE` has parameters 1〜3.
- `ISS-0022-FEATURE` no longer contains the legacy term.

## Verdict

PASS. All pre-issues migrated to `## パラメーター` with content preserved, decisions merged, and numbering normalized.
