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

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | A specification style in which every requirement is paired with testable scenarios written as GIVEN/WHEN/THEN and normative statements use SHALL/MUST. The root `openspec/specs/**/spec.md` files use this notation. |
| Request | Request (要求) | A human's "I want ..." statement. It is the top layer of the requirement hierarchy and the origin of an issue. |
| Issue | Issue (課題) | The current problem or gap derived from a request. It is discussed in a GitHub Issue and recorded as `docs/issues/ISS-<NNNN>-<TYPE>.md`; see [issue rules](issue-rules.md). |
| Requirement Specification | Requirement Specification (要件・仕様) | The observable behavior contract derived from an issue. It is written as `### Requirement:` blocks with `#### Scenario:` examples and SHALL/MUST statements. |
| Design | Design (設計) | How a requirement is realized: architecture, module layout, technical decisions, and trade-offs. It is recorded in `design.md`. |
| Requirement | Requirement | One normative statement in a specification (`### Requirement:`). A Request (要求) is the human need; a Requirement (要件) is the specification-level contract that satisfies it. |
| Scenario | Scenario | A testable example under a requirement (`#### Scenario:`) written with GIVEN/WHEN/THEN steps. |
| Change | Change | An OpenSpec unit of work under `openspec/changes/<name>/` containing a proposal, delta specs, design, and tasks. |
| Evidence | Evidence | The `evidence/<task-id>/` artifacts that prove a `[verify]` task result: `README.md` plus `check.sh` and `result.txt`, or `review.md`; see [change evidence](../openspec/specs/change-evidence/spec.md). |
| Traceability | Traceability | The chain from an issue to a proposal, requirements, scenarios, test cases, tests, and implementation annotations (`ISS-` → `REQ-` → `SCN-` → `UT-`/`IT-` → `@implements`). |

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
