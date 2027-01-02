# Spec Delta

## ADDED Requirements

### Requirement: Artifact completeness checks in pre-review CI workflow
`.github/workflows/pr-check.yml` MUST run `ai-ddd verify --profile docs --target .`, `ai-ddd evidence --check --target .`, `openspec validate --strict` for each active change (logging a skip when none exist), `openspec validate --specs`, `diff -u AGENTS.md CLAUDE.md`, and traceability matrix freshness verification across the reference examples.

#### Scenario: Pre-review CI workflow executes completeness checks
- **GIVEN** `.github/workflows/pr-check.yml`
- **WHEN** the workflow definition is inspected
- **THEN** it includes steps for `verify --profile docs`, `evidence --check`, active-change `openspec validate --strict`, `openspec validate --specs`, `diff -u AGENTS.md CLAUDE.md`, and example traceability freshness
