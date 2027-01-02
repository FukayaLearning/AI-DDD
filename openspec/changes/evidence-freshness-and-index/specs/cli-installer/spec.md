## ADDED Requirements

### Requirement: Evidence CLI index and reproduce flags
`ai-ddd evidence` SHALL support `--index --change <name>` to write `openspec/changes/<name>/evidence/index.md` and `--check --reproduce` to opt into re-executing `check.sh` scripts, reporting skip reasons when optional toolchains are missing.

#### Scenario: CLI generates index and runs reproduce check
- **GIVEN** an active change with completed `[verify]` task evidence
- **WHEN** `ai-ddd evidence --index --change <name>` and `ai-ddd evidence --check --change <name> --reproduce` run
- **THEN** `evidence/index.md` is generated and both commands exit with code 0 when results match
