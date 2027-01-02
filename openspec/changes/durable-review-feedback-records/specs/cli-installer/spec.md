## ADDED Requirements

### Requirement: Review feedback CLI and verifier integration
The CLI SHALL expose `ai-ddd review <finding|perspective|consolidate|resolve|check>` (and `ai-ddd review --check`). `verifyProject` MUST invoke `checkReviews` in both `docs` and `ddd` profiles, skipping cleanly when no review-feedback records exist.

#### Scenario: Verifier invokes checkReviews cleanly across profiles
- **GIVEN** a repository with no review-feedback records or with a closed verified record
- **WHEN** `ai-ddd verify --profile docs` or `ai-ddd verify --target <dir>` runs
- **THEN** verification succeeds, while an open review record causes verification to fail
