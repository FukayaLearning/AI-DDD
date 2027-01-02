# Design

## Approach

Implement ISS-0058-FEATURE using zero new dependencies and additive, backwards-compatible extensions:

1. **`src/provisional.js`**:
   - Exports `DECISION_CLASSES = ["internal", "external-deferrable", "blocking"]`, `PROVISIONAL_BOUNDARIES = ["behavioral", "ui-copy"]`, and `PROVISIONAL_RESOLUTIONS = ["promoted-permanent", "retired-fixed"]`.
   - `resolveConfigValue({ envKey, configKey, defaultValue, env = process.env, config = {}, parse })`: checks `env[envKey]` (ignoring `undefined` and empty string `""`), then dot-path lookup on `config` via `configKey`, then `defaultValue`; returns `{ value, source: "env" | "config" | "default", key }`.
   - `loadProvisionalConfig(definitions, options)`: resolves an array/map of definitions at startup (no dynamic runtime reload), validating each entry's boundary first via `validateProvisionalBoundary`.
   - `validateProvisionalBoundary(entry)`: ensures `boundary` is valid and rejects `boundary === "ui-copy"` when `envKey` is set (UI copy belongs in `presentation/i18n/` catalogs with TODO markers).
   - `resolveProvisionalTodo({ targetDir = ".", runId, todoId, resolution, note = "", now = new Date().toISOString() })`: validates `runId`, `todoId`, and `resolution` (`promoted-permanent` | `retired-fixed`), updates `docs/loops/<run-id>/state.json` in place with `resolution`, `resolvedAt`, and `note`, appends a checkpoint entry, and refreshes `updatedAt`.
2. **`src/leakage.js`**:
   - Append `{ name: "env-access", regex: /\b(?:process\.env\.[A-Z0-9_]+|os\.environ\b|os\.getenv\b|os\.Getenv\b|env::var\b)/g }` to `DEFAULT_LEAKAGE_RULES`.
   - Existing allowlist and incremental scoping rules apply unchanged.
3. **`src/cli.js`**:
   - Add `ai-ddd loop todo-resolve --run-id <id> --todo-id <tid> --resolution <promoted-permanent|retired-fixed> [--note <text>] [--target <dir>] [--json]`.
4. **Schema, Skills & Documentation**:
   - Add `## Provisional External Specifications` to `schemas/ddd-driven/templates/design.md` (no breaking artifact-graph change; keep `version: 4`) and copy to all 4 `examples/*/openspec/schemas/ddd-driven/templates/design.md`.
   - Update `skills/ddd-workflow/SKILL.md`, `skills/loop-hotl/SKILL.md`, and `skills/loop-hootl/SKILL.md` and sync across root tool dirs (`.{agents,claude,github,hermes}/skills/`) and all 4 examples.
   - Author `docs/provisional-specs.md` (+ stamped `docs/provisional-specs.ja.md`) and register it in `ai-ddd.config.json` `verification.docs`.

## Spec-Leakage Preservation

- `spec.md` describes only observable configurable outcomes, default behavior, and boundaries; env var names, config file formats, and precedence tables belong in `design.md`, `docs/provisional-specs.md`, and loop reports.
- Note: the new `env-access` rule in `src/leakage.js` matches `process.env.<KEY>`, `os.environ`, `os.getenv`, `os.Getenv`, and `env::var`. In our own `specs/spec-leakage/spec.md` we mention them to specify the rule — wait: `checkSpecLeakage` scans active change delta specs only in `ddd-driven` profile, not `docs` profile, so platform delta specs remain valid.
