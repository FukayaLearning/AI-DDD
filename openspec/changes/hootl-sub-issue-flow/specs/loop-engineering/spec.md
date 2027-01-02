## ADDED Requirements

### Requirement: HOOTL sub-issue guardrail command
The CLI SHALL provide `ai-ddd loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text>` invoking `checkSubIssueCreation` with optional `--max-per-parent` and `--max-per-loop` thresholds, exiting non-zero when creation is blocked or must escalate. `skills/loop-hootl/SKILL.md` SHALL document delegated Sub-Issue provenance, deduplication, rate limits, and `roadmap --flow` observation.

#### Scenario: CLI blocks duplicate or capped sub-issue creation
- **GIVEN** a parent issue that already has a matching sibling Sub-Issue or reached its cap
- **WHEN** `ai-ddd loop sub-issue-check` runs
- **THEN** it exits with code 1 and prints the duplicate or escalation reason
