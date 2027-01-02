---
name: loop-hotl
description: Human-on-the-Loop (HOTL) batch execution workflow for EPIC or release branches. Aligns goals upfront, executes OpenSpec changes sequentially with deterministic ai-ddd loop state and checkpoints, handles non-blocking external details via provisional defaults and TODOs, and pauses at the batch review boundary with a structured report.
---

# Loop HOTL Skill (Human-on-the-Loop)

Use this skill when executing a multi-change EPIC or release batch where initial goals and parameters are aligned with the human upfront and human review happens at the **batch boundary** rather than after every individual change.

This skill **coexists** with existing OpenSpec skills (`openspec-propose`, `openspec-apply-change`, `openspec-sync-specs`, `openspec-archive-change`) and `ddd-workflow`. It does **not** replace them.

## 1. Execution Profile

- **Mode**: `HOTL`
- **Review Unit**: GitFlow `release/*` batch branch as the final human review unit (`develop` is the source for `release/*`; `epic/*` branches are internal integration)
- **Incremental Sync**: Run `openspec-sync-specs` per feature before merging into `epic/*` / `release/*`
- **Post-Merge Follow-Up**: `HOTL` follow-up PRs remain open for human merge (`git.postMergeFollowupMerge.HOTL = "human"`)
- **Human Responsibility**: Upfront goal/parameter alignment, batch review approval at the `release/*` boundary, and resolution of escalations.
- **PR Metadata Labels**:
  - `Mode: HOTL`
  - `Review-Unit: <unit>`

## 2. Step-by-Step Workflow

### Phase A: Initial Human Goal & Parameter Alignment
1. Confirm the ordered list of target issues (each already `status: ready` with parameters decided).
2. Confirm the batch working branch, target base branch, and review boundary.
3. Confirm pre-agreed operating rules (provisional defaults allowed for non-blocking details, escalation triggers, retry cap).

### Phase B: Initialize Deterministic Loop State
```bash
node bin/ai-ddd.js loop init \
  --run-id <run-id> \
  --mode HOTL \
  --unit <review-unit> \
  --branch <working-branch> \
  --base <base-branch>
```
This creates `docs/loops/<run-id>/state.json` so progress survives session resets across all supported AI tools.

### Phase C: Sequential Change Execution Loop
For each issue in order:
1. Run `openspec-propose` (creating `proposal.md` with `Issue: ISS-<NNNN>-<TYPE>`, delta `specs/`, `design.md`, `tasks.md`, and required translations). Commit the post-propose baseline and update the issue status to `proposed`.
2. Run `openspec-apply-change` following **1-task = 1-commit** discipline. For `[verify]` tasks, capture reproducible evidence under `openspec/changes/<change>/evidence/<task-id>/`.
3. For non-blocking external specification ambiguities (`external-deferrable`), use a startup-resolved configurable provisional default (`env > config file > built-in default`; keep UI copy inside `presentation/i18n/` catalogs, never env-overridden copy), record it via `--todo "id|summary|configKey|trigger"`, and keep going without stopping. After human decisions finalize a provisional spec, close it with `ai-ddd loop todo-resolve --run-id <run-id> --todo-id <tid> --resolution promoted-permanent|retired-fixed` (see `docs/provisional-specs.md`).
4. Run `openspec-sync-specs` to merge delta specs into `openspec/specs/` incrementally, validate with `openspec validate --specs`, and update the issue status to `review`.
5. Record a checkpoint:
   ```bash
   node bin/ai-ddd.js loop checkpoint \
     --run-id <run-id> \
     --change <change-name> \
     --issue ISS-<NNNN>-<TYPE> \
     --status completed \
     --spec-diff "<summary>" \
     --behavior "<summary>" \
     --evidence openspec/changes/<change-name>/evidence/<task-id>/README.md \
     --note "<note>"
   ```
6. Commit the updated `docs/loops/<run-id>/state.json` and push progress to the batch branch.

### Phase D: Batch Review Boundary
After all target changes finish and full verification passes:
1. Update loop status to `review` and generate the structured report:
   ```bash
   node bin/ai-ddd.js loop checkpoint --run-id <run-id> --run-status review --note "Ready for batch review"
   node bin/ai-ddd.js loop report --run-id <run-id> --target .
   node bin/ai-ddd.js loop check --target .
   ```
2. Commit `docs/loops/<run-id>/state.json` and `docs/loops/<run-id>/report.md`, push to origin, and **stop** for human batch review.

## 3. Escalation Conditions (When to Stop)

Pause immediately, record a `--risk` checkpoint with `--run-status escalated`, and ask the human **only** when encountering:
1. Irreversible data changes.
2. Security, privacy, or legal/compliance constraints.
3. Conflicting specifications that cannot be reconciled cleanly.
4. Repeated verification/fix failures exceeding the configured retry cap or run budgets.

## 4. Review/Fix Cycles, Guards & Rollback

- Check `ai-ddd loop guard --run-id <run-id> --change <name>` before starting or retrying a change (enforces `loop.budgets` and `.ai-ddd/loop-pause` / `AI_DDD_LOOP_PAUSE` kill switch).
- Record independent-subagent reviews with `ai-ddd loop review-cycle`; exit only when deterministic checks pass, blocking findings are zero, and reports are complete.
- Address human batch-review feedback in the same branch without rewriting history; for defective merged commits, generate an audited revert plan via `ai-ddd loop rollback --run-id <run-id> --commit <sha>` (see `docs/loop-workflows.md`).
