# Review: Task 3.2

## Scope

- Target files: `AGENTS.md`, `CLAUDE.md`, `README.md`
- Reference: `docs/issue-rules.md` §4/§5

## Viewpoints

1. **Agent instruction**: agents must keep issue parameters open and must not mark them decided without a human decision.
2. **README description**: the issue-roadmap section refers to the parameter format.
3. **Consistency**: `AGENTS.md` and `CLAUDE.md` are identical.
4. **No legacy term**: the three documents do not retain the old section name.

## Expected

- `AGENTS.md` and `CLAUDE.md` contain "Keep issue parameters open with numbered options and recommendations; do not mark them decided without a human decision."
- `README.md` says the workflow rules include the parameter format.
- `diff AGENTS.md CLAUDE.md` is empty.
- `grep -n '未決' AGENTS.md CLAUDE.md README.md` returns no matches.

## Actual

- Both agent files contain the parameter instruction and are byte-identical.
- `README.md` refers to the "parameter format".
- The legacy-term grep returns no matches.

## Verdict

PASS. The agent rules and README use the parameter terminology consistently with `docs/issue-rules.md`.
