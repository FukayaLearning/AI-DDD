# Review: Task 1.2

## Scope

- Target file: `docs/issue-rules.md`
- Reference: `docs/issues/ISS-0027-CHORE.md`, `openspec/changes/issue-parameters/design.md`

## Viewpoints

1. **Section naming**: `## パラメーター` replaces the old open-question and decision sections.
2. **Format**: undecided and decided parameter formats are both defined, with numbering and options.
3. **Decision authority**: only a human decision may mark a parameter `[x]`.
4. **Synchronization**: the GitHub Issue body follows the same parameter format and numbering.
5. **No legacy terms**: the document does not retain the old section names.

## Expected

- §4 defines `## パラメーター`, numbering from 1, options with recommendation/notes, and the decided format with the value on the parameter line.
- §5 states that decided parameters remain in `## パラメーター` and no separate decision section is created.
- §2 requires the GitHub Issue body to use the same parameter format and numbering.
- §3 allows undecided parameters while `status: ready` but requires deciding them at the start of work.
- §7 prohibits AI from marking parameters decided on its own or inventing decision values.
- `grep -n '未決\|決定事項' docs/issue-rules.md` returns no matches.

## Actual

- §4 defines the undecided format (`* [ ] N. ...` with `* [ ]` options) and the decided format (`* [x] N. <name>: <value>（選択肢X）` with the chosen option marked).
- §5 states that decisions are made by humans, that decided parameters stay in `## パラメーター`, and that no separate decision section is allowed.
- §2 uses the parameter format for GitHub Issue body synchronization.
- §3 allows undecided parameters for `ready` issues but requires deciding them at the start of work.
- §7 prohibits marking parameters `[x]` without a human decision and inventing decision values.
- The legacy-term grep returns no matches.

## Verdict

PASS. The rules consistently use `## パラメーター`, define both undecided and decided formats, preserve human decision authority, and remove the old section names.
