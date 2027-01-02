# Design

## Approach

1. **`src/roadmap.js`**:
   - Export `ORIGINS = ["human", "ai-sub-issue"]`.
   - Extend `readIssueFile` to return `origin` (`data.origin || "human"`), `parent` (`data.parent || ""`), and `delegatedAt` (`data.delegated_at || ""`).
   - Keep `REQUIRED_FIELDS` unchanged (`agreed` remains present as an empty key on `ai-sub-issue`).
   - In `checkRoadmap`:
     - Validate `origin` in `ORIGINS` (`[Invalid Origin]`).
     - For `origin === "human"`: keep `agreed` `YYYY-MM-DD` validation unchanged.
     - For `origin === "ai-sub-issue"`: require empty `agreed` (`[Misrepresented Human Agreement]`), valid `delegated_at` (`[Invalid Delegated Date]`), existing `parent`, acyclic parent chain (`[Parent Cycle]`), and human-agreed root ancestor (`[Invalid Parent Issue]`).
     - Keep `[Undecided Parameters]` enforced on `status: ready` regardless of origin.
   - In `renderRoadmap`: render `delegated:${issue.delegatedAt}` in `Agreed` when `issue.origin === "ai-sub-issue"`.
   - Export `checkSubIssueCreation({ targetDir, parentId, title, runId, maxPerParent = 10, maxPerLoop = 20 })` using normalized token Jaccard similarity (`>= 0.75`).
   - Export `buildIssueFlowReport({ targetDir, runId })` combining `docs/issues/` and optional `docs/loops/<runId>/state.json`.
2. **`src/cli.js`**:
   - Add `roadmap --flow [--run-id <id>] [--target <dir>] [--json]`.
   - Add `loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text> [--max-per-parent <n>] [--max-per-loop <n>] [--target <dir>] [--json]`.
3. **Docs & Skill**:
   - Update `docs/issue-rules.md` (+ stamped `.ja.md`) and `skills/loop-hootl/SKILL.md` (synced across root + 4 examples).
