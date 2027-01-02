# Glossary

This glossary is the first place to look when a platform term (for example USDM, Request, Issue, Requirement Specification, or Design) needs clarification. It defines AI-DDD platform vocabulary and intentionally does not define Bounded Context domain terms.

## Two vocabulary layers

AI-DDD manages vocabulary in two layers:

| Layer | Location | What belongs here |
| :--- | :--- | :--- |
| Platform meta vocabulary | `docs/glossary.md` (this file) | Terms about the AI-DDD platform, the OpenSpec workflow, DDD concepts, and the tools and agents used by the platform |
| Bounded Context domain vocabulary | `docs/domain/ubiquitous-language.md` in generated projects, and the reference examples ([TypeScript](../examples/typescript/docs/domain/ubiquitous-language.md), [Python](../examples/python/docs/domain/ubiquitous-language.md), [Go](../examples/go/docs/domain/ubiquitous-language.md), [Rust](../examples/rust/docs/domain/ubiquitous-language.md)) | Domain proper nouns that have meaning only inside one Bounded Context |

The glossary MUST NOT define domain proper nouns. The ubiquitous language (UL) is the single source of truth for Bounded Context domain terms. When a domain term is needed, follow the UL link for the relevant context instead of duplicating its definition here.

## Platform Meta Terms

### Representation Mapping: Requirements Engineering, USDM, and AI-DDD

| Layer | Term ID | General Requirements Engineering (e.g., IPA, Reference) | USDM Reference | AI-DDD Representation |
| :--- | :--- | :--- | :--- | :--- |
| Request | `Request` | Stakeholder request / need ("I want ...") | Request hierarchy (upper-level Request + Reason) | `## 要求` in `docs/issues/ISS-*.md` / GitHub Issue |
| *(Issue)* | `Issue` | Problem, defect, or change need to manage | Outside USDM (project management unit) | `docs/issues/ISS-<NNNN>-<TYPE>.md` / GitHub Issue |
| Requirement | `Requirement` | Requirement (agreed "What" the system must satisfy) | Request elements reconstructed into OpenSpec (not synonymous with USDM Request) | `### Requirement:` (`REQ-...`) block in `spec.md` |
| Specification | `Specification` | External specification (concrete behavior, I/O, constraints) | Specification (concrete behavior realizing a Request) | Normative SHALL/MUST behavior, conditions, and constraints in `spec.md` (internal specs belong in `design.md`) |
| Scenario | `Scenario` | Acceptance / verification example | Outside USDM (verification example, not USDM Specification) | `#### Scenario:` (`GIVEN/WHEN/THEN`) under a Requirement in `spec.md` |
| Design | `Design` | Design ("How" to realize requirements and specs) | Outside USDM (design phase) | `openspec/changes/*/design.md` |

*Note: This table shows how concepts are represented in AI-DDD for reference, not strict equivalence or 1-to-1 correspondence. In particular, USDM's Request is not identical to OpenSpec's `Requirement`, and USDM's Specification is distinct from OpenSpec's `Scenario`.*

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | A requirement specification method (proposed by Yoshio Shimizu) that structures Requests, Reasons, Explanations, and Specifications using request hierarchies, specification groups, categories, and labels. GIVEN/WHEN/THEN and SHALL/MUST are not inherent USDM syntax. AI-DDD adopts USDM's idea of structuring requests into verifiable specifications, while using OpenSpec (`### Requirement:` + SHALL/MUST + `#### Scenario:`) as its concrete notation. |
| Request | Request (要求) | A stakeholder's "I want ..." need or wish (conceptually aligned with a Request in general requirements engineering and USDM's upper-level Request). It may be unstructured or subjective and can trigger an issue. |
| Issue | Issue (課題) | An AI-DDD operational unit for managing requests, observed defects, quality improvements, documentation work, or other change needs (outside USDM's elements). It is discussed in a GitHub Issue and recorded as `docs/issues/ISS-<NNNN>-<TYPE>.md`; see [issue rules](issue-rules.md). |
| Requirement | Requirement (要件) | An essential condition or contract ("What") agreed upon for the system. In AI-DDD, USDM request elements are reconstructed into OpenSpec `### Requirement:` blocks with SHALL/MUST statements in `spec.md` (a representation mapping, not synonymous with USDM's Request). |
| Specification | Specification (仕様) | Concrete observable behavior, inputs/outputs, conditions, and constraints defined at a testable granularity to satisfy a requirement. In AI-DDD, it is expressed as normative SHALL/MUST behavior and condition statements in `spec.md` (distinct from `#### Scenario:` verification examples; internal specifications are recorded in `design.md`). |
| Requirement Specification | Requirement Specification (要件・仕様書) | The artifact that bundles requirements ("What"), external specifications (normative behavior, conditions, and constraints), and verification scenarios derived from issues. In AI-DDD, this corresponds to `openspec/specs/**/spec.md`. |
| Scenario | Scenario (シナリオ) | A testable concrete example (`#### Scenario:`) written with GIVEN/WHEN/THEN steps to verify a requirement and its specification. It is not a USDM Specification or a normative SHALL/MUST statement, but an acceptance/test example. |
| Design | Design (設計) | How requirements and specifications are realized ("How"): architecture, module layout, internal specifications, technical decisions, and trade-offs. It is recorded in `design.md`. |
| Change | Change | An OpenSpec unit of work under `openspec/changes/<name>/` containing a proposal, delta specs, design, and tasks. |
| Evidence | Evidence | The `evidence/<task-id>/` artifacts that prove a `[verify]` task result: `README.md` plus `check.sh` and `result.txt`, or `review.md`; see [change evidence](../openspec/specs/change-evidence/spec.md). |
| Traceability | Traceability | The chain from an issue to a proposal, requirements, scenarios, test cases, tests, and implementation annotations (`ISS-` → `REQ-` → `SCN-` → `UT-`/`IT-` → `@implements`). |
| Loop Engineering | Loop Engineering | Structured multi-change and autonomous AI development workflows backed by deterministic CLI state, checkpoints, automated verification gates, and explicit human review boundaries. |
| HITL | Human-in-the-Loop (HITL) | Review mode where a human reviews and approves each single OpenSpec change before merging. |
| HOTL | Human-on-the-Loop (HOTL) | Review mode where goals and parameters are aligned upfront, AI executes a batch of changes (such as an EPIC or release) autonomously with checkpoints, and the human reviews at the batch boundary. |
| HOOTL | Human-out-of-the-Loop (HOOTL) | Review mode where AI executes work autonomously under a human-aligned parent goal and strict automated gates, while the human observes issue intake, completion, and escalations. |
| Execution Profile | Execution Profile | The configured combination of review mode (`HITL`, `HOTL`, or `HOOTL`), review unit, merge authority, loop limits, and reporting requirements for a workflow run. |
| Batch Branch | Batch Branch | An EPIC or release branch grouping multiple OpenSpec changes for coordinated integration and `HOTL` batch review, exempted from `1 PR = 1 change` only under explicit auditable criteria. |
| Provisional Specification | Provisional Specification | A deferrable external user-visible specification implemented with a configurable provisional default (overridable via environment variable or config file) and tracked as a TODO so development loops do not stall waiting for human input. |

## DDD Strategic Terms

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| Bounded Context | Bounded Context | The boundary within which one domain model and one ubiquitous language have a single, unambiguous meaning. AI-DDD uses one repository per Bounded Context as a platform convention. |
| Ubiquitous Language | Ubiquitous Language | The domain vocabulary shared by domain experts and code inside a Bounded Context. It is recorded in `docs/domain/ubiquitous-language.md` and is the single source of truth for domain terms. |
| Context Map | Context Map | A map of the relationships between Bounded Contexts, recorded in `docs/domain/context-map.md`. |
| Subdomain | Subdomain | A part of the problem space, classified as Core, Supporting, or Generic. |
| Shared Kernel | Shared Kernel | A model subset intentionally shared by two Bounded Contexts. It is not intra-context utility code. |
| Anti-Corruption Layer | Anti-Corruption Layer (ACL) | A translation boundary that protects a Bounded Context's model from another context's model. |

## DDD Tactical Terms

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| Aggregate | Aggregate | A consistency boundary that groups entities and value objects that must change together. |
| Aggregate Root | Aggregate Root | The single entry point through which an aggregate is accessed and modified. |
| Entity | Entity | An object whose identity, not its attributes, defines equality. |
| Value Object | Value Object | An immutable object defined by its attributes, with no identity of its own. |
| Domain Event | Domain Event | A record of something meaningful that happened in the domain, published after a successful state transition. |
| Repository | Repository | A persistence abstraction owned by the domain for retrieving and storing aggregates. |
| Domain Service | Domain Service | A domain operation that does not naturally belong to an entity or value object. |
| Factory | Factory | A creation or reconstitution entry point that enforces domain invariants. |
| UseCase | UseCase (Application Service) | Application-layer orchestration mapped one-to-one to an OpenSpec scenario and annotated with `@implements REQ-...`. |
| Port | Port | An application-layer interface for an external system, implemented by infrastructure. |
| Adapter | Adapter | An infrastructure implementation of a port, including gateways and repositories. |
| DTO | DTO (Data Transfer Object) | A data-only object used to cross layer boundaries without exposing domain internals. |
| Domain Error | Domain Error | A typed value representing a domain invariant violation. It is distinct from infrastructure errors. |
| Optimistic Concurrency | Optimistic Concurrency | Conflict detection based on a version attribute, typically checked when persisting an aggregate. |

## Tools and Agents

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| OpenSpec | OpenSpec | The spec-driven workflow and CLI used to create changes, validate specifications, and archive completed work. |
| ddd-driven | ddd-driven | The custom OpenSpec schema in this platform: proposal → specs → design → test-plan → tasks, with embedded Strategic and Tactical DDD contracts. |
| ai-ddd | ai-ddd | The zero-dependency Node.js CLI that initializes projects, verifies governance, generates traceability matrices, and checks roadmaps and evidence. |
| Claude Code | Claude Code | An AI coding agent used to author and implement OpenSpec changes. |
| Antigravity | Antigravity | An AI coding environment supported by the platform's agent skill deployment. |
| Hermes Agent | Hermes Agent | An AI agent supported by the platform's agent skill deployment. |
| GitHub Copilot | GitHub Copilot | An AI coding assistant supported by the platform's agent skill deployment. |
| Main Agent | Main Agent | The agent role that maintains context and authors artifacts from proposal through implementation. |
| Execution Subagent | Execution Subagent | The agent role that performs mechanical builds, verification, coverage, and integration test runs. |
| Independent Review Subagent | Independent Review Subagent | The agent role that audits files with zero prior context, focusing on specifications, ubiquitous language, and governance. |
