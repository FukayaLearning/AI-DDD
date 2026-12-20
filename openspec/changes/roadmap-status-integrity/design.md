# Design

## Helpers in `src/roadmap.js`
- `findUndecidedParameters(body)`: extracts the `## Parameters` or `## パラメーター` section up to the next `## ` heading and collects top-level unchecked items (`/^[-*]\s+\[ \]\s+(.*)$/`). Indented option lines (`  * [ ] Option B: ...`) are intentionally ignored so preserved unchosen options do not trigger false positives.
- `classifyChangeLocation(root, change)`: checks both `openspec/changes/<change>` (active) and `openspec/changes/archive/*` (exact or `*-<change>` suffix, archived).

## Rules in `checkRoadmap`
- `status === "ready"`: reject if `findUndecidedParameters(issue.body).length > 0` with `[Undecided Parameters]`.
- `status === "proposed" | "review"`: require non-empty `change` (existing), reject `[Archived Change]` if only in archive, `[Missing Change Directory]` if nowhere.
- `status === "done"`: empty `change` is allowed (ISS-0022-FEATURE#2 Option A). If non-empty, reject `[Unarchived Change]` if still active (and not archived), `[Missing Change Directory]` if nowhere.
- Machine-readable JSON output already works via `ai-ddd roadmap --check --json`.

## Existing Issue Migration (ISS-0022-FEATURE#3 Option A)
- Move issues with undecided parameters (`ISS-0007`, `0008`, `0009`, `0012`, `0018`, `0019`, `0020`) from `status: ready` to `status: hold`.
- Sync already-decided `[x]` parameters from GitHub for `ISS-0021`, `0023`, `0024`, `0025` (and parameter 1 of `ISS-0020`) and re-stamp their `.ja.md` siblings.
- Update `ISS-0022-FEATURE` itself to `status: proposed` (then `review` in Task 2.1).
