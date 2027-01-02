# Design

## Context

See [proposal.md](./proposal.md) for motivation and decided parameters from `ISS-0056-FEATURE`.
Currently:
- `src/installer.js` deploys only `skills/ddd-workflow/SKILL.md` to `.{agents,claude,github,hermes}/skills/ddd-workflow/SKILL.md`.
- `scripts/check-drift.mjs` checks drift across `examples/{typescript,python,go,rust}/` only for `schemas/ddd-driven/` and `ddd-workflow/SKILL.md`.
- `src/cli.js` dispatches commands using pure Node.js built-ins with zero external dependencies.
- `docs/glossary.md` and `docs/glossary.ja.md` define platform meta vocabulary and are checked by `ai-ddd glossary --check`.

## Goals / Non-Goals

**Goals:**
- Ship immediately usable `loop-hotl` and `loop-hootl` skills across all 4 supported AI tool directories so the remaining Loop Engineering EPIC issues can be executed in HOTL mode.
- Provide a minimal, zero-dependency, deterministic `ai-ddd loop` CLI (`init`, `checkpoint`, `report`, `check`) backed by `docs/loops/<run-id>/state.json` and `docs/loops/<run-id>/report.md`.
- Keep all 4 reference examples synchronized via `scripts/check-drift.mjs`.
- Register the 7 new platform meta terms in `docs/glossary.md` and `docs/glossary.ja.md`.

**Non-Goals:**
- Branch protection rules, batch `pr-scope` exemptions, `post-merge-close` multi-change handling, and GitFlow `openspec sync` timing (deferred to `ISS-0057-FEATURE`).
- Pre-review CI completeness gates such as `evidence --check` and `openspec validate --strict` (deferred to `ISS-0019-FEATURE`).
- Provisional external specification configuration conventions and `presentation/i18n/` boundary rules (deferred to `ISS-0058-FEATURE`).
- Autonomous reviewer/fix/merge orchestration loops, budget limits, kill switches, and revert automation (deferred to `ISS-0059-FEATURE`).
- AI-created Sub-Issue provenance, `roadmap --check` schema extensions, and deduplication/rate-limit rules (deferred to `ISS-0060-FEATURE`).

## Decisions

### 1. Loop State & Report Storage Layout
Store each loop run under `docs/loops/<run-id>/`:
- `state.json`: machine-readable source of truth containing:
  - `schemaVersion`: `1`
  - `runId`: kebab-case identifier (e.g., `epic-loop-engineering`)
  - `mode`: `"HITL" | "HOTL" | "HOOTL"`
  - `reviewUnit`: string (e.g., `epic/loop-engineering`, `release/v0.2.0`, `issue-56`)
  - `branch`: working branch name
  - `baseBranch`: target base branch name (default `"master"`)
  - `status`: `"active" | "review" | "completed" | "paused" | "escalated"`
  - `createdAt`, `updatedAt`: ISO 8601 timestamps
  - `changes`: array of `{ name, issueId, status, specDiffSummary, behaviorSummary, evidencePath }`
  - `provisionalTodos`: array of `{ id, summary, configKey, trigger }`
  - `risks`: array of `{ id, severity, summary, mitigation }`
  - `issueFlow`: `{ created, active, completed, blocked, exceptions }`
  - `checkpoints`: array of `{ timestamp, change, status, note }`
- `report.md`: deterministically rendered Markdown report with PR metadata labels (`Mode: ...`, `Review-Unit: ...`) and sections aligned with `docs/reviews/` (`ISS-0018` / `ISS-0008`).

**Rationale:** Keeping `state.json` and `report.md` in git-tracked files under `docs/loops/<run-id>/` avoids external database/API dependencies, survives conversation/context resets across Claude Code, Antigravity, Hermes Agent, and GitHub Copilot, and stays auditable after PR merge.

**Alternatives considered:**
- Storing loop state only in conversation history: rejected because multi-change loops lose context across sessions.
- Storing state only in GitHub Issue comments/labels: rejected because external mutable state violates AI-DDD reproducibility.

### 2. CLI Surface (`src/loop.js` + `src/cli.js`)
Add `src/loop.js` exporting pure, testable functions:
- `initLoopRun({ targetDir, runId, mode, reviewUnit, branch, baseBranch, now })`
- `recordCheckpoint({ targetDir, runId, change, issueId, status, note, specDiffSummary, behaviorSummary, evidencePath, todo, risk, now })`
- `generateLoopReport({ targetDir, runId, write })`
- `formatPrSummary({ state })`
- `checkLoopRuns({ targetDir })`

Wire `ai-ddd loop <init|checkpoint|report|check>` into `src/cli.js` with `--json` support. When no `docs/loops/` directory exists, `ai-ddd loop check` exits 0 with a skipped summary (matching `roadmap --check` behavior).

### 3. Dedicated Skills (`loop-hotl` & `loop-hootl`)
- `skills/loop-hotl/SKILL.md`:
  1. Initial human goal & parameter alignment (confirm target issues, branch strategy, review boundary).
  2. Initialize loop state with `ai-ddd loop init --mode HOTL`.
  3. Process each issue sequentially through OpenSpec (`propose` -> `apply` -> verify -> `sync` -> `ai-ddd loop checkpoint`).
  4. Generate batch review report with `ai-ddd loop report` and pause at the batch review boundary for human approval.
- `skills/loop-hootl/SKILL.md`:
  1. Confirm human-aligned parent goal and autonomy guardrails.
  2. Initialize loop state with `ai-ddd loop init --mode HOOTL`.
  3. Process delegated work items with deterministic checks, checkpointing, and issue-flow tracking.
  4. Emit monitoring report (`ai-ddd loop report`) and escalate only on blocking conditions (irreversible data changes, security/legal constraints, spec conflicts, or repeated failures).

Both skills coexist with existing OpenSpec skills and reference `ai-ddd loop` for deterministic state.

### 4. Multi-Agent Distribution & Drift Prevention
Generalize `src/installer.js` and `scripts/check-drift.mjs` from a single `ddd-workflow` skill to:
```js
export const PLATFORM_SKILLS = ["ddd-workflow", "loop-hotl", "loop-hootl"];
```
Deploy all 3 skills to `.{agents,claude,github,hermes}/skills/<skill>/SKILL.md` in both the root repository, `examples/{typescript,python,go,rust}/`, and any newly initialized project via `ai-ddd init`.

### 5. Glossary Additions
Add the following 7 terms to the Platform Meta Terms table in `docs/glossary.md` and `docs/glossary.ja.md`:
- `Loop Engineering`
- `HITL`
- `HOTL`
- `HOOTL`
- `Execution Profile`
- `Batch Branch`
- `Provisional Specification`

Re-stamp `docs/glossary.ja.md` with `ai-ddd i18n stamp`.

## Risks / Trade-offs

- **[Skill file duplication across 4 tool dirs x 5 repos]** → `scripts/check-drift.mjs` enforces byte-for-byte parity (with CRLF normalization) against `skills/<name>/SKILL.md`.
- **[Unmerged `polish-glossary-usdm-labels` active change]** → Only append the 7 new rows to the Platform Meta Terms table without touching the representation mapping table or `USDM` row, avoiding conflicts with `ISS-0055`.
- **[Existing `tests/cli.test.mjs` assumptions]** → Verify existing installer assertions during Task 2.1 and update only if they explicitly enumerate installed skill names.
