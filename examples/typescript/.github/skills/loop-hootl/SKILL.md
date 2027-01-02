---
name: loop-hootl
description: Human-out-of-the-Loop (HOOTL) autonomous execution workflow for human-aligned parent goals. Uses deterministic ai-ddd loop state, checkpoints, issue-flow reporting, and strict automated gates while escalating only on blocking conditions.
---

# Loop HOOTL Skill (Human-out-of-the-Loop)

Use this skill when executing work under a human-aligned parent goal where the human observes issue intake, progress, completion, and exceptions rather than reviewing every change or batch manually.

This skill **coexists** with existing OpenSpec skills (`openspec-propose`, `openspec-apply-change`, `openspec-sync-specs`, `openspec-archive-change`) and `ddd-workflow`. It does **not** replace them.

## 1. Execution Profile

- **Mode**: `HOOTL`
- **Review Unit**: Human-aligned parent goal / autonomous run
- **Merge Authority**: Governed solely by `git.hootlMergePolicy` (`ISS-0057#4` — strict automated gates + audit log; disabled by default). Post-merge follow-up PRs follow `git.postMergeFollowupMerge.HOOTL` (`"auto"`).
- **Human Responsibility**: Define the parent goal and autonomy guardrails, monitor generated reports and issue flow, and intervene on escalations.
- **PR Metadata Labels**:
  - `Mode: HOOTL`
  - `Review-Unit: <unit>`

## 2. Step-by-Step Workflow

### Phase A: Parent Goal & Guardrail Confirmation
1. Verify the parent goal issue/specification and confirm autonomy guardrails (scope boundary, escalation triggers, retry cap, budget caps, kill switch).
2. Confirm that required automated verification gates pass cleanly in CI/local checks.

### Phase B: Initialize Deterministic Loop State
```bash
node bin/ai-ddd.js loop init \
  --run-id <run-id> \
  --mode HOOTL \
  --unit <parent-goal-unit> \
  --branch <working-branch> \
  --base <base-branch>
```

### Phase C: Autonomous Execution & Checkpointing
1. For each delegated work item (keeping `1 Issue = 1 Requirement = 1 Change`):
   - Execute `openspec-propose` -> `openspec-apply-change` (1-task = 1-commit) -> verification evidence -> `openspec-sync-specs`.
   - Resolve non-blocking external details (`external-deferrable`) with startup-resolved configurable provisional defaults (`env > config file > built-in default`; keep UI copy in `presentation/i18n/` catalogs), record them with `--todo`, and clean up finalized items via `ai-ddd loop todo-resolve --resolution promoted-permanent|retired-fixed` (see `docs/provisional-specs.md`).
   - Run deterministic checks and independent review before advancing.
   - Record checkpoints and issue-flow updates via `ai-ddd loop checkpoint`.
2. Emit structured monitoring reports periodically and at run completion:
   ```bash
   node bin/ai-ddd.js loop report --run-id <run-id> --target .
   node bin/ai-ddd.js loop check --target .
   ```

## 3. Escalation Conditions

Escalate immediately with `--run-status escalated` and a `--risk` entry only when encountering:
1. Irreversible data changes.
2. Security, privacy, or legal/compliance constraints.
3. Conflicting specifications or ambiguous parent-goal boundaries.
4. Repeated verification/fix failures exceeding the retry cap or configured run budget limits.

## 4. Review/Fix Cycles, Guards & Rollback

- Enforce run budgets and the kill switch (`ai-ddd loop pause` / `resume`, `.ai-ddd/loop-pause`, `AI_DDD_LOOP_PAUSE`) via `ai-ddd loop guard` before every iteration.
- Record independent-subagent review cycles via `ai-ddd loop review-cycle`; never exit or auto-merge while deterministic checks fail or blocking findings remain.
- Plan or execute audited reverts for defective autonomous merges via `ai-ddd loop rollback --run-id <run-id> --commit <sha>` (see `docs/loop-workflows.md`).

## 5. Delegated Sub-Issue Intake & Flow Tracking

- Create AI Sub-Issues **only** under a human-agreed parent (`origin: ai-sub-issue`, `parent: ISS-...`, `delegated_at: YYYY-MM-DD`, empty `agreed:`). Keep `1 Issue = 1 Requirement = 1 Change` and settle non-blocking external details via `ISS-0058` provisional defaults so `status: ready` passes `[Undecided Parameters]`.
- Run `ai-ddd loop sub-issue-check --run-id <run-id> --parent <ISS-...> --title "<text>"` before creating a Sub-Issue to enforce sibling deduplication and per-parent / per-loop caps (escalating when reached).
- Emit compact intake/consumption summaries for human observation via `ai-ddd roadmap --flow --run-id <run-id>` (see `docs/issue-rules.md`).
