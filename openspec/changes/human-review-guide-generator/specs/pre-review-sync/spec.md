## ADDED Requirements

### Requirement: PR template references review guide and human checklist
`.github/pull_request_template.md` MUST include placeholders for `Issue`, `Change`, `Base Branch`, `Mode`, and `Review-Unit`, links/references to `docs/reviews/<change>/guide.md` and `evidence/index.md`, recommended reading order, and a concise human-focused review checklist keeping mechanical checks delegated to CI.

#### Scenario: PR template carries review guide and metadata fields
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** inspecting the template
- **THEN** it includes `Issue`, `Change`, `Base Branch`, `Mode`, `Review-Unit`, `guide.md`, `evidence/index.md`, reading order, and human-focused checklist items
