# Review: Task 5.2

## Scope

- Repository-wide Markdown audit: `grep -rn '未決' --include='*.md' .` excluding `node_modules`
- Reference: `openspec/changes/issue-parameters/design.md` (risks and migration plan)

## Viewpoints

1. **Active rules and docs**: no legacy term in `docs/issue-rules.md`, `AGENTS.md`, `CLAUDE.md`, or `README.md`.
2. **Pre-issues**: no legacy term in migrated pre-issues other than the issue that defines the rename.
3. **Generated roadmap**: the only legacy term in `docs/roadmap.ja.md` comes from `ISS-0027-CHORE`'s title.
4. **History**: archive changes keep their historical wording.
5. **Self-reference**: this change's planning/evidence files describe the old term intentionally.

## Expected

- No legacy term in active rules, agent docs, README, or migrated pre-issues.
- `ISS-0027-CHORE` may use the old term because it is the issue that requests the rename.
- `docs/roadmap.ja.md` may show the old term only through `ISS-0027-CHORE`'s `title_ja`.
- `openspec/changes/archive/**` may retain the old term as history.
- `openspec/changes/issue-parameters/**` may retain the old term when describing the migration.

## Actual

- `docs/issue-rules.md`, `AGENTS.md`, `CLAUDE.md`, and `README.md`: no matches.
- Migrated pre-issues: no matches except `ISS-0027-CHORE`.
- `docs/roadmap.ja.md`: one row, `ISS-0027-CHORE`, whose title describes the rename.
- Archive changes: matches remain as historical records.
- `openspec/changes/issue-parameters/`: matches are limited to the proposal, design, tasks, and evidence that describe the rename.

## Verdict

PASS. The only remaining occurrences are the issue that defines the rename, its generated roadmap row, archive history, and this change's own description. No unintended drift remains in active rules or migrated pre-issues.
