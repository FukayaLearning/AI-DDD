# Loop Engineering EPIC Handoff

## Branch & Baseline

- **Working branch**: `epic/loop-engineering`
- **Base commit before proposal**: `76a71b7` on `chore/register-loop-engineering-issues` (all 10 EPIC issues finalized and marked `ready`, GitHub Issues #8, #9, #18, #19, #20, #56–#60 synced).
- **Current commit content**: Post-propose planning baseline for `loop-engineering-profiles` (`ISS-0056-FEATURE`) plus this handoff document.

## Current State

- `ISS-0056-FEATURE` (`openspec/changes/loop-engineering-profiles/`) is `status: proposed`.
  - All 4 planning artifacts (`proposal.md`, `specs/loop-engineering/spec.md`, `design.md`, `tasks.md`) are complete and pass `openspec validate loop-engineering-profiles --strict`.
  - **No implementation files have been edited yet.** Start directly at **Task 1.1** in `tasks.md`.
- The other 9 EPIC issues are `status: ready` with all parameters decided (`* [x]`):
  - `ISS-0009-FEATURE`, `ISS-0057-FEATURE`, `ISS-0019-FEATURE`, `ISS-0058-FEATURE`, `ISS-0059-FEATURE`, `ISS-0060-FEATURE`, `ISS-0008-CHORE`, `ISS-0018-FEATURE`, `ISS-0020-FEATURE`.
- Unrelated active change `openspec/changes/polish-glossary-usdm-labels/` (`ISS-0055-CHORE`, `status: hold`) is untouched.

## Execution Order (1 → 10)

| # | Issue ID | Status | Scope / Notes |
| :-- | :--- | :--- | :--- |
| 1 | `ISS-0056-FEATURE` | `proposed` | **NEXT**: Apply `loop-engineering-profiles` (`1.1`–`2.2`), then run `ai-ddd loop init --run-id epic-loop-engineering --mode HOTL --unit epic/loop-engineering` |
| 2 | `ISS-0009-FEATURE` | `ready` | Base branch config, merge commit policy (`ISS-...` + `Change:` in subject), solo branch protection |
| 3 | `ISS-0057-FEATURE` | `ready` | GitFlow `develop` → `release` branch strategy, batch `pr-scope` exemption, `post-merge-close` multi-change follow-up PR handling, `openspec sync` timing |
| 4 | `ISS-0019-FEATURE` | `ready` | Pre-review CI completeness gates (`verify --profile docs`, `evidence --check`, `openspec validate --strict`, docs link check) — prerequisite for autonomous merging |
| 5 | `ISS-0058-FEATURE` | `ready` | Configurable provisional external specifications, `presentation/i18n/` boundary, `spec-leakage` compliance, cleanup lifecycle |
| 6 | `ISS-0059-FEATURE` | `ready` | HITL/HOTL/HOOTL AI review/fix/merge workflows, run budget limits, kill switch, rollback procedure |
| 7 | `ISS-0060-FEATURE` | `ready` | HOOTL Sub-Issue creation, `origin`/`parent` front-matter, `roadmap --check` schema updates, deduplication/rate limits, issue-flow report |
| 8 | `ISS-0008-CHORE` | `ready` | Durable review feedback records (1-finding-1-file with comment ID, per-perspective progress tracking, consolidation & GitHub comment cleanup) |
| 9 | `ISS-0018-FEATURE` | `ready` | Human review guide (`docs/reviews/<change>/guide.md`) aligned with loop report foundation |
| 10 | `ISS-0020-FEATURE` | `ready` | Evidence freshness, opt-in `--reproduce`, `evidence/index.md` generation (grandfathered for archived changes) |

## Key Non-Default Human Decisions to Preserve

- **`ISS-0057#1` (Option B)**: GitFlow-style — `develop` is the source for `release` branches, and `release` is the final human review unit.
- **`ISS-0008#4` (Option D)**: Store each review finding as its own file keyed by a comment ID (matching the GitHub PR review comment ID when connected) and track per-perspective review progress in a dedicated file/directory to avoid multi-agent conflicts. After all perspectives complete, consolidate related findings into a single grouped finding so related fixes can be applied together (and delete original individual GitHub PR review comments after consolidation).

## Immediate Next Action (Remote / Fresh Session)

1. Ensure you are on `epic/loop-engineering` (`git pull origin epic/loop-engineering`).
2. Run `openspec-apply-change` for `loop-engineering-profiles`.
   - The post-propose baseline is already committed on `epic/loop-engineering`.
   - Implement tasks `1.1` through `2.2` sequentially using the **1-task = 1-commit** rule (including updating `tasks.md` checkboxes and capturing `evidence/2.2/`).
3. After `loop-engineering-profiles` completes and passes `2.2 [verify]`, initialize the live HOTL loop run:
   ```bash
   node bin/ai-ddd.js loop init --run-id epic-loop-engineering --mode HOTL --unit epic/loop-engineering
   ```
4. Proceed sequentially through issues #2 (`ISS-0009-FEATURE`) through #10 (`ISS-0020-FEATURE`), recording checkpoints with `ai-ddd loop checkpoint`.
