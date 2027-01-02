# Provisional External Specifications

This document defines how AI development loops handle undecided external specifications without stalling on human input while keeping code configurable, specs free of implementation leakage, and TODOs cleaned up once decisions are finalized.

## 1. Decision Classes

Open decisions fall into three classes (`DECISION_CLASSES` in `src/provisional.js`):

| Class | Owner | Behavior |
| :--- | :--- | :--- |
| `internal` | AI | Decide autonomously (e.g., internal error mapping, HTTP status semantics, refactor structure). |
| `external-deferrable` | AI provisional -> Human review | Continue using a startup-resolved configurable default, record a stable TODO (`ai-ddd loop checkpoint --todo`), and expose it in the loop report. |
| `blocking` | Human escalation | Pause immediately and escalate (`--run-status escalated`) **only** for irreversible data changes, security/privacy/legal constraints, or conflicting specifications. |

## 2. Platform vs. Generated-Application Scope

- **AI-DDD Platform**: Defines conventions, `design.md` template section (`## Provisional External Specifications`), `spec-leakage` checks (`env-access`), `src/provisional.js` helpers, and loop TODO tracking (`ai-ddd loop todo-resolve`).
- **Generated Applications**: Apply the precedence and boundary rules below to their runtime configuration and `presentation/i18n/` catalogs.

## 3. Startup Configuration Precedence

Behavioral provisional parameters resolve **once at process startup** (changes take effect on restart/redeploy; no dynamic runtime reload is required):

1. **Environment variable** (`envKey`, ignoring unset or empty string `""`)
2. **Configuration file** (`configKey`, dot-path lookup)
3. **Built-in default** (`defaultValue`)

## 4. Boundary with `presentation/i18n/`

- **UI copy (`boundary: "ui-copy"`)**: User-facing strings and `DomainError` display messages belong in `presentation/i18n/` catalogs (switched via `APP_LOCALE`), marked with TODO tracking for provisional wording. Do **not** create separate environment-variable overrides for UI copy.
- **Behavioral parameters (`boundary: "behavioral"`)**: Thresholds, feature flags, timeouts, retry counts, and external contract parameters use environment/configuration overrides.

`validateProvisionalBoundary` rejects `boundary: "ui-copy"` entries that specify an `envKey`.

## 5. `spec-leakage` Compliance

- `spec.md` describes only observable configurable outcomes and default behavior in Ubiquitous Language.
- Environment variable names, config file formats, and precedence tables belong in `design.md`, `docs/provisional-specs.md`, and `docs/loops/<run-id>/report.md`.
- `DEFAULT_LEAKAGE_RULES` includes `env-access`, flagging `process.env.<KEY>`, `os.environ`, `os.getenv`, `os.Getenv`, and `env::var` in English base `spec.md` files.

## 6. Human Adjustments & TODO Cleanup Lifecycle

1. If a human adjusts only the configured value (no observable contract change), update configuration/i18n catalog and close the TODO.
2. If the observable contract changes, open a follow-up OpenSpec change without rewriting history.
3. Close every finalized provisional TODO explicitly so provisional keys do not sprawl:

```bash
node bin/ai-ddd.js loop todo-resolve \
  --run-id <run-id> \
  --todo-id <TODO-ID> \
  --resolution <promoted-permanent|retired-fixed> \
  --note "<decision summary>"
```

- `promoted-permanent`: Keep the configuration key as permanent runtime configuration.
- `retired-fixed`: Promote the decision into fixed spec/i18n values and retire the provisional key.
