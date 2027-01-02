## ADDED Requirements

### Requirement: Provisional external specifications section in design template
The `ddd-driven` `design.md` template SHALL include a `## Provisional External Specifications` section documenting provisional behavioral config keys, precedence (`env > config > default`), startup effect, `presentation/i18n/` UI copy boundary, TODO IDs, and cleanup resolution, while keeping schema version `4`.

#### Scenario: Design template includes provisional specifications section
- **GIVEN** `schemas/ddd-driven/templates/design.md` and synchronized example copies
- **WHEN** inspecting the template and `schema.yaml`
- **THEN** `design.md` contains `## Provisional External Specifications` and `schema.yaml` remains version `4`
