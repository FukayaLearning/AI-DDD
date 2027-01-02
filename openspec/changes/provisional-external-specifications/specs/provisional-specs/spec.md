# provisional-specs Specification

## Purpose

Define how AI development loops classify undecided specifications, resolve provisional external behavioral configuration at startup (`env > config file > default`), preserve the `presentation/i18n/` copy boundary, and clean up provisional TODOs after human decisions.

## ADDED Requirements

### Requirement: Decision classification and blocking escalation rules
The platform SHALL classify open decisions into `internal`, `external-deferrable`, and `blocking` via `DECISION_CLASSES`. Only irreversible data changes, security/legal constraints, or conflicting specifications MUST escalate as `blocking`; `external-deferrable` items MUST continue using configurable provisional defaults plus TODO records.

#### Scenario: Blocking vs deferrable classification is explicit
- **GIVEN** the exported `DECISION_CLASSES` constant in `src/provisional.js`
- **WHEN** callers inspect the valid decision classes
- **THEN** it contains `internal`, `external-deferrable`, and `blocking`

### Requirement: Startup configuration precedence resolution
`resolveConfigValue` and `loadProvisionalConfig` SHALL resolve behavioral parameters at startup with strict precedence `environment variable > configuration file > built-in default`. Empty or unset environment variables MUST fall through to the configuration file, then to the built-in default, and return the chosen `source` (`env`, `config`, or `default`).

#### Scenario: Precedence selects env over config over default
- **GIVEN** a provisional parameter with `envKey`, `configKey`, and `defaultValue`
- **WHEN** `resolveConfigValue` runs with both env and config present, config only, and neither set
- **THEN** it returns `{ value, source: "env" }`, `{ value, source: "config" }`, and `{ value, source: "default" }` respectively

### Requirement: Boundary between UI copy and behavioral config
`validateProvisionalBoundary` SHALL classify UI copy under `presentation/i18n/` catalogs (with TODO-tracked provisional entries) and reserve environment/configuration overrides for behavioral thresholds, feature flags, and external contract parameters. Attempting to register UI copy as an env-backed provisional key MUST fail validation with an actionable message.

#### Scenario: UI copy configured as env override is rejected
- **GIVEN** a provisional entry with `boundary: "ui-copy"` and a non-empty `envKey`
- **WHEN** `validateProvisionalBoundary` validates it
- **THEN** it returns `ok: false` instructing callers to manage UI copy in `presentation/i18n/`

### Requirement: Provisional TODO cleanup lifecycle
`resolveProvisionalTodo` and `ai-ddd loop todo-resolve` SHALL close an open provisional TODO in `docs/loops/<run-id>/state.json` using only `promoted-permanent` or `retired-fixed`, recording `resolution`, `resolvedAt`, and optional `note`. Invalid resolutions or unknown TODO IDs MUST fail cleanly.

#### Scenario: Todo resolution updates loop state and report
- **GIVEN** a loop run with an open provisional TODO `TODO-1`
- **WHEN** `ai-ddd loop todo-resolve --run-id <id> --todo-id TODO-1 --resolution retired-fixed --note "Fixed in copy"` runs
- **THEN** `state.json` records `resolution: "retired-fixed"` with `resolvedAt` and `note`, and `loop report` shows `retired-fixed` in the status column

### Requirement: Platform documentation and skill guidance
The repository SHALL ship `docs/provisional-specs.md` (with stamped `.ja.md` registered in `ai-ddd.config.json`) and document decision classification, startup precedence, `presentation/i18n/` boundary, `spec-leakage` rules, and cleanup workflow in `skills/ddd-workflow/SKILL.md`, `skills/loop-hotl/SKILL.md`, and `skills/loop-hootl/SKILL.md`, synced across root and all four examples.

#### Scenario: Docs and skills cover provisional external specification policy
- **GIVEN** the updated repository docs and skill copies
- **WHEN** `node scripts/check-drift.mjs` and `ai-ddd verify --profile docs --target .` run
- **THEN** both succeed with zero drift or translation errors
