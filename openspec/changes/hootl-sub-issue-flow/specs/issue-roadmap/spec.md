## ADDED Requirements

### Requirement: AI Sub-Issue provenance and delegated agreement semantics
`src/roadmap.js` SHALL parse optional `origin` (`human` | `ai-sub-issue`, default `human`), `parent`, and `delegated_at` fields. When `origin` is `ai-sub-issue`, `agreed` MUST be empty (else `[Misrepresented Human Agreement]`), `delegated_at` MUST be `YYYY-MM-DD`, `parent` MUST trace without cycles to a human-agreed ancestor, and `[Undecided Parameters]` MUST remain enforced on `status: ready`. The roadmap `Agreed` column SHALL render `delegated:<date>`.

#### Scenario: Misrepresented agreement and valid delegated Sub-Issue
- **GIVEN** an `ai-sub-issue` file with `agreed: 2027-01-02` versus one with empty `agreed`, valid `delegated_at`, and a human parent
- **WHEN** `checkRoadmap` and `renderRoadmap` run
- **THEN** the first fails with `[Misrepresented Human Agreement]`, while the second passes and renders `delegated:<date>` in the `Agreed` column

### Requirement: Sub-Issue deduplication, rate caps, and flow reporting
`checkSubIssueCreation` SHALL verify parent existence, reject exact or near-duplicate sibling titles (Jaccard >= 0.75), and enforce per-parent and per-loop caps with `escalate: true` when reached. `buildIssueFlowReport` and `ai-ddd roadmap --flow` SHALL summarize human vs AI Sub-Issue counts by status, parent groups, exceptions, and links.

#### Scenario: Duplicate and cap checks escalate cleanly
- **GIVEN** a human parent with existing AI Sub-Issues
- **WHEN** `checkSubIssueCreation` checks a near-duplicate title or exceeds `maxPerParent` / `maxPerLoop`
- **THEN** it returns `allowed: false` with the duplicate reference or `escalate: true`
