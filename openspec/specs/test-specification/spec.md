# test-specification Specification

## Purpose
Plan testing during design and maintain integration test specs (normal paths plus systematically derived abnormal paths) and unit test specs so tests verify specs and design rather than merely chasing coverage.

## Requirements

### Requirement: Test plan artifact at design time
A `ddd-driven` change MUST create `test-plan.md` after `specs` and `design` and before `tasks`. The test plan MUST include scope, test levels (unit/integration), test environment, entry/exit criteria, whether non-functional tests are needed, and the list of test case IDs added, modified, or retired by the change.

#### Scenario: Tasks are blocked until the test plan exists
- **GIVEN** a change where `proposal`, `specs`, and `design` are complete and `test-plan.md` does not yet exist
- **WHEN** `openspec status --change <name>` runs
- **THEN** `test-plan` is shown as ready and `tasks` is shown as blocked

### Requirement: Integration test specification with normal-path cases
Each capability's integration test specification MUST define at least one normal-path `IT-` case per Scenario, mapping GIVEN to preconditions, WHEN to steps, and THEN to expected results. Each case states user-observable behavior (UI, response, persisted state) as the expected result.

#### Scenario: Scenario becomes an integration test case
- **GIVEN** `SCN-ORD-001-01` (creating a valid draft order)
- **WHEN** the integration test specification is authored
- **THEN** an `IT-` case exists whose preconditions, steps, and expected result match the Scenario's GIVEN/WHEN/THEN and runs against the real distributed binary/container/library

### Requirement: Systematic abnormal-path derivation
Per capability, the integration test specification MUST address every item in the abnormal-path derivation checklist (input boundaries/invalid values, invalid state transitions, external dependency failures [timeout/rejection/unavailable], persistence failures, duplicate/concurrent operations, missing targets, and per-locale rendering) by defining an `IT-` case or stating a non-applicability rationale. Each case records the test design technique used.

#### Scenario: Unaddressed checklist item is rejected
- **GIVEN** the "external dependency failure" checklist item has neither an `IT-` case nor a non-applicability rationale
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the unaddressed checklist item and spec file

#### Scenario: External dependency failure is tested end-to-end
- **GIVEN** an integration test environment where the payment service returns a rejection
- **WHEN** a user confirms a draft order
- **THEN** the integration test verifies an error is shown in the UI and the order remains saved as `Draft`

### Requirement: Unit test specification per design element
The unit test specification MUST enumerate design elements per layer/module (value objects, aggregate invariants and state transitions, aggregate encapsulation, Factory create/reconstitute separation, Entity identity, domain-event lifecycle, mappers, gateway error conversion, and Presentation branches), and record the test design technique, inputs, expected result, and rationale (corresponding `REQ`/`SCN` or design decision) for each `UT-` case.

#### Scenario: Unit test case documents its rationale
- **GIVEN** a `Quantity` value object (1..100)
- **WHEN** the unit test specification is authored
- **THEN** `UT-` cases using boundary value analysis for inputs 0, 1, 100, and 101 are listed with expected results and requirement ID rationale

### Requirement: Coverage as an exit criterion, not the objective
Test plan exit criteria MUST include all three conditions: all test cases passing, traceability check passing, and 100% C1 coverage. Tests without a corresponding test specification entry (no test case ID) MUST be reported as violations regardless of coverage contribution.

#### Scenario: Coverage-only test without a test case ID
- **GIVEN** a unit test that only executes branches without carrying a test case ID
- **WHEN** `ai-ddd verify --target <dir>` runs
- **THEN** the command fails with exit code 1 and reports the unlinked test

### Requirement: Model integrity test cases
Each reference implementation MUST maintain `UT-` cases verifying aggregate and value-object encapsulation, Factory create vs. reconstitute separation, Entity identity equality, value-object self-validation, and domain-event lifecycle. Coverage-only tests lacking these MUST be reported as violations.

#### Scenario: External mutation and forged value objects are rejected
- **GIVEN** a test attempting unauthorized external construction or mutation of an aggregate or value object
- **WHEN** unit tests run
- **THEN** the language's visibility, type, or factory validation rejects it and the test verifies that rejection

#### Scenario: Creation and reconstitution are tested separately
- **GIVEN** `Order`'s create API and reconstitute API
- **WHEN** tests attempt new creation (fixed to `Draft`, `version = 0`, empty events), reconstitution from persisted states (`Confirmed`/`Cancelled`, `version`), and reconstitution with invariant violations
- **THEN** tests verify creation forbids directly specifying transitioned states, invalid reconstitution (invalid lines, negative `version`, etc.) is rejected, and only valid reconstitution succeeds with empty uncommitted events

#### Scenario: Domain-event lifecycle is verified
- **GIVEN** an aggregate after confirmation or cancellation
- **WHEN** testing either event dispatch or record-only policy
- **THEN** tests/verification confirm event clearing after dispatch or explicit spec/design declaration for record-only policy

#### Scenario: Entity identity equality is verified
- **GIVEN** two `Order` instances sharing the same `OrderId` but with different states
- **WHEN** equality is checked
- **THEN** tests verify identity equality returns true rather than failing on full-attribute comparison

### Requirement: Verification claims are backed by captured evidence
When a task asserts that schema validation, tests, coverage, traceability, or drift checks passed, the change SHALL include `evidence/<task-id>/result.txt` with the exact command and exit code, or `review.md` with per-file observations for non-executable checks. Prose-only assertions in `tasks.md` or commit messages SHALL NOT be accepted as verification evidence.

#### Scenario: Executable verification claim has captured output
- **GIVEN** a `[verify]` task claiming `npm test`, `ai-ddd verify`, `ai-ddd trace --check`, or `npm run verify:examples` passed
- **WHEN** the evidence directory is inspected
- **THEN** `result.txt` contains the exact command, its output, and the exit code, and `README.md` records the task commit and checked files

#### Scenario: Context verification claim has per-file observations
- **GIVEN** a `[verify]` task claiming specification leakage, ubiquitous-language consistency, or archive structure was checked
- **WHEN** the evidence directory is inspected
- **THEN** `review.md` lists each viewpoint and each file's expected and observed result, with any regex commands used for the check
