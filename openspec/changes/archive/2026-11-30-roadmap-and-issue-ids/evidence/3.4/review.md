# Evidence: task 3.4

- Task: 3.4 [verify] Review documentation consistency for the issue roadmap conventions.
- Commit: 8418072
- Files:
  - `README.md`
  - `AGENTS.md`
  - `CLAUDE.md`
  - `openspec/changes/roadmap-and-issue-ids/proposal.md`
- Command: `grep -n "ai-ddd roadmap\|Issue roadmap\|docs/issues/" README.md`, `grep -n "Issue Roadmap\|ISS-<NNNN>\|docs/issues/\|docs/roadmap.md\|Issue: ISS" AGENTS.md CLAUDE.md`, `grep -n "^Issue:" openspec/changes/roadmap-and-issue-ids/proposal.md`, `diff AGENTS.md CLAUDE.md`, `node bin/ai-ddd.js roadmap --check --target .`
- Result: PASS

## Viewpoints

| Viewpoint | Files | Expected | Observed | Result |
| :-- | :-- | :-- | :-- | :-- |
| README documents the roadmap commands | `README.md` | `ai-ddd roadmap --write` and `ai-ddd roadmap --check` appear in the CLI usage | lines 56-60 show both commands | PASS |
| README explains `docs/issues/` and the generated roadmap | `README.md` | source of truth and generated view are explained, and `done` / `rejected` are omitted | line 73 explains both and the omission | PASS |
| AGENTS.md carries the conventions | `AGENTS.md` | ID format, front-matter, agreement evidence, generated roadmap, verification, and traceability | lines 53-60 cover all six points | PASS |
| CLAUDE.md carries the same conventions | `CLAUDE.md` | same as AGENTS.md | lines 53-60 match AGENTS.md | PASS |
| AGENTS.md and CLAUDE.md stay identical | `AGENTS.md`, `CLAUDE.md` | `diff` reports no differences | `IDENTICAL` | PASS |
| Proposal declares its source issue | `openspec/changes/roadmap-and-issue-ids/proposal.md` | `Issue: ISS-0010-FEATURE` immediately after `# Proposal` | line 3 is `Issue: ISS-0010-FEATURE` | PASS |
| Documented command runs | `README.md` | the documented `ai-ddd roadmap --check --target .` executes | `SKIP: No docs/issues/ directory in ...`, exit code 0 | PASS |
