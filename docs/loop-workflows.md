# Loop Review, Fix, Guard, and Merge Workflows

This document defines the operational contract for AI review/fix cycles, loop exit criteria, mode-specific merge authority, run budgets, kill switches, and audited rollbacks across `HITL`, `HOTL`, and `HOOTL` execution profiles (`ISS-0059-FEATURE`).

## 1. Independent AI Reviewer

- Every change runs an **independent review subagent with zero prior context** (aligned with the 3-role workflow in `skills/ddd-workflow/SKILL.md`).
- Record each cycle with `ai-ddd loop review-cycle --run-id <id> --change <name> [--blocking <n>] [--resolved <n>] [--passed]`.

## 2. Exit Criteria & Retry Cap

`evaluateExitCriteria` permits exiting a change loop **only** when all three hold:
1. Deterministic verification checks pass.
2. Zero blocking review findings remain open.
3. The structured loop report (`docs/loops/<run-id>/report.md`) is complete.

Repeated failures are capped at `loop.budgets.maxRetriesPerChange` (default `3`); exceeding the cap escalates the run (`--run-status escalated`).

## 3. Merge Authority (Single Source of Truth: `ISS-0057#4`)

`getMergeAuthority` enforces:

| Mode | Internal Branches (`feat/*`, `epic/*`, `develop`) | Base / Release Branch (`master`, `release/*`) |
| :--- | :--- | :--- |
| `HITL` | Human approval required | Human approval required |
| `HOTL` | AI merge permitted | Human batch approval required |
| `HOOTL` | AI merge permitted | Permitted only when `git.hootlMergePolicy.enabled: true` and `requireStrictCi: true` |

## 4. Human Review Feedback

- Address human feedback in the **same working branch**, re-run checks and independent review, and record resolution without rewriting Git history.

## 5. Run Budgets & Kill Switch

Configure defaults in `ai-ddd.config.json`:

```json
"loop": {
  "budgets": {
    "maxChanges": 20,
    "maxIterations": 50,
    "maxRetriesPerChange": 3
  },
  "killSwitchFile": ".ai-ddd/loop-pause",
  "killSwitchEnv": "AI_DDD_LOOP_PAUSE"
}
```

- Evaluate before starting/retrying work: `node bin/ai-ddd.js loop guard --run-id <id> [--change <name>]`
- Pause / resume repository-wide: `node bin/ai-ddd.js loop pause --reason "..."` / `node bin/ai-ddd.js loop resume`

## 6. Safe Rollback Procedure

Never force-push or rewrite history for defective autonomous merges. Produce (and optionally run) a revert plan logged to both `state.json` and `git.hootlMergePolicy.auditLogPath` (`docs/loops/audit.jsonl`):

```bash
node bin/ai-ddd.js loop rollback --run-id <id> --commit <sha> --reason "<why>"
node bin/ai-ddd.js loop rollback --run-id <id> --commit <sha> --reason "<why>" --execute
```
