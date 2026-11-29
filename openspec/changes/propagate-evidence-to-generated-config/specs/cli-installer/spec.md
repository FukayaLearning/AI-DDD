# cli-installer Spec Delta

## ADDED Requirements

### Requirement: Generated project configuration carries verification evidence rules
`ai-ddd init` SHALL include the `[verify]` verification-evidence convention in the generated `openspec/config.yaml` (`rules.tasks` and `operations.apply.guidance`) and in the generated `AGENTS.md`.

#### Scenario: Generated configuration carries evidence rules
- **GIVEN** `ai-ddd init` completes for any language and distribution
- **WHEN** the generated `openspec/config.yaml` is inspected
- **THEN** `rules.tasks` and `operations.apply.guidance` include the `[verify]` tag, the `evidence/<task-id>/` layout (`README.md` with `Task:`/`Commit:`/`Files:`/`Result:`, plus `check.sh` + `result.txt` or `review.md`), the requirement to commit evidence with the task, and preservation of `evidence/` on archive

#### Scenario: Generated AGENTS.md carries evidence convention
- **GIVEN** `ai-ddd init` completes
- **WHEN** the generated `AGENTS.md` is inspected
- **THEN** it documents the `[verify]` tag, the `evidence/<task-id>/` layout, committing evidence with the task, and the `ai-ddd evidence --check` command
