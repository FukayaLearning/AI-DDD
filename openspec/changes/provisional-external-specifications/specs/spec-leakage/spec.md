## ADDED Requirements

### Requirement: Environment-variable access leakage detection
`DEFAULT_LEAKAGE_RULES` in `src/leakage.js` SHALL include an `env-access` rule matching raw environment-variable lookup expressions (`process.env.<KEY>`, `os.environ`, `os.getenv`, `os.Getenv`, and `env::var`) in English base `spec.md` files, reporting them as `[Spec Leakage] <rel>:<line> '<term>' (env-access)`.

#### Scenario: Raw env access expressions in spec.md are flagged
- **GIVEN** an active change `spec.md` referencing `process.env.RETRY_LIMIT`, `os.getenv`, `os.Getenv`, or `env::var`
- **WHEN** `checkSpecLeakage` runs
- **THEN** each occurrence is reported with rule `(env-access)`
