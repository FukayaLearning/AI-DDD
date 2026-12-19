# traceability Specification

## Purpose
Cross-reference requirements, scenarios, test cases, test code, and implementations with stable IDs so a traceability matrix can be generated and uncovered or orphan references can be detected mechanically.

## Requirements

### Requirement: Stable identifiers for requirements and scenarios
`ddd-driven` specs MUST prefix each Requirement heading with `REQ-<CTX>-<NNN>` and each Scenario heading with `SCN-<CTX>-<NNN>-<NN>` including its parent requirement number. `<CTX>` is the Bounded Context prefix from project config, and assigned IDs MUST NOT be reused even after deletion.

#### Scenario: Spec headings carry identifiers
- **GIVEN** a spec for the `ordering` context (prefix `ORD`)
- **WHEN** a new requirement and scenario are added
- **THEN** headings take the form `### Requirement: REQ-ORD-004 <name>` and `#### Scenario: SCN-ORD-004-01 <name>`

#### Scenario: Duplicate or malformed identifier is rejected
- **GIVEN** two scenarios sharing the same `SCN-` ID, or a Scenario heading lacking an ID
- **WHEN** `ai-ddd trace --target <dir> --check` runs
- **THEN** the command fails with exit code 1 and reports the duplicate or missing heading

### Requirement: Test case and implementation annotations
Each case in a test specification MUST declare a `UT-<CTX>-<NNN>` (unit) or `IT-<CTX>-<NNN>` (integration) ID and the `REQ`/`SCN` ID or design element it verifies. Automated tests MUST include the test case ID in their test name, and Application layer UseCase implementations MUST declare implemented `REQ` IDs via `@implements` annotations.

#### Scenario: Automated test references its test case
- **GIVEN** `IT-ORD-007` (verifying `SCN-ORD-002-03`) is defined in the integration test specification
- **WHEN** the integration test is implemented
- **THEN** the test name contains `IT-ORD-007`, and the traceability matrix links `SCN-ORD-002-03` → `IT-ORD-007` → test file

### Requirement: Traceability matrix generation
The CLI SHALL generate a requirements → scenarios → test cases → test code → implementations table via `ai-ddd trace --target <dir>` and write it to `docs/traceability/matrix.md`. With `--format json`, it SHALL output the same data as JSON to stdout. The generated file states that it must not be edited by hand.

#### Scenario: Matrix lists every requirement with its coverage
- **GIVEN** a project with ID-tagged specs, test specs, test code, and implementations
- **WHEN** `ai-ddd trace --target <dir>` runs
- **THEN** `docs/traceability/matrix.md` lists every `REQ` row with its scenarios, UT/IT cases, test files, and implementation files

### Requirement: Traceability gap detection
`ai-ddd trace --check` MUST fail with exit code 1 when any of the following occur: a Scenario lacking an integration test case, a Requirement lacking `@implements`, a test case lacking automated test code, a test case/test/annotation referencing a nonexistent ID, or a missing 1-to-1 mapping between Scenarios and Application layer UseCase tests. `ai-ddd verify` MUST include this check.

#### Scenario: Scenario without an integration test case
- **GIVEN** no `IT-` case in the test specification references `SCN-ORD-003-02`
- **WHEN** `ai-ddd trace --target <dir> --check` runs
- **THEN** the command fails with exit code 1 and reports the uncovered `SCN-ORD-003-02`

#### Scenario: Orphan reference in tests
- **GIVEN** test code references `UT-ORD-099`, which does not exist in any test specification
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the orphan reference file and ID

#### Scenario: Scenario lacks a one-to-one UseCase test
- **GIVEN** `SCN-ORD-001-02` lacks a corresponding Application layer UseCase test, or a single `UT-` case covers multiple Scenarios without explicit mapping
- **WHEN** `ai-ddd trace --target <dir> --check` runs
- **THEN** the command fails with exit code 1 and reports the Scenario and `UT-` case missing a 1-to-1 mapping

### Requirement: Issue-to-requirement traceability chain
In projects using the roadmap, the trace chain MUST be established as `ISS-<NNNN>-<TYPE> --> proposal.md Issue: line --> REQ-<CTX>-NNN --> SCN- --> UT-/IT- --> @implements`. Any `ISS` referenced by a `proposal.md` `Issue:` line MUST exist in `docs/issues/`.

#### Scenario: Issue is traceable to requirements
- **GIVEN** a `proposal.md` declaring `Issue: ISS-0010-FEATURE` and `docs/issues/ISS-0010-FEATURE.md`
- **WHEN** traceability is inspected
- **THEN** the chain `ISS-0010-FEATURE` → `proposal.md` → `REQ-<CTX>-NNN` → `SCN-` → `UT-/IT-` → `@implements` can be followed

#### Scenario: Proposal references a missing issue
- **GIVEN** `proposal.md` declares `Issue: ISS-0010-FEATURE` but `docs/issues/ISS-0010-FEATURE.md` does not exist
- **WHEN** `ai-ddd roadmap --check --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the missing `ISS` reference
