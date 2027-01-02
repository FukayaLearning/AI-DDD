# review-guide Specification

## Purpose

Generate persistent, human-readable review guides under `docs/reviews/<change>/guide.md` on explicit command so reviewers receive reading order, requirement-to-file mappings, evidence references, and a checklist focused strictly on human judgment without duplicating CI checks or auto-posting to GitHub.

## ADDED Requirements

### Requirement: Persistent human review guide generation
`generateReviewGuide` SHALL support both active (`openspec/changes/<change>`) and archived (`openspec/changes/archive/*-<change>`) changes and write `docs/reviews/<change>/guide.md` when `write` is true. The guide MUST include Issue/Change metadata, reading order, Requirements and Scenarios, REQ-to-file mapping, evidence index reference (linked only if the target file exists), `.gitattributes` collapsed-artifact note, and a compact PR body snippet without auto-posting to GitHub.

#### Scenario: Guide generated for active and archived changes without broken links
- **GIVEN** an active change or an archived change directory with `proposal.md` and `specs/`
- **WHEN** `generateReviewGuide` runs with `write: true`
- **THEN** `docs/reviews/<change>/guide.md` is written containing requirements, scenarios, reading order, and compact PR summary with zero broken relative Markdown links

### Requirement: Checklist delegates mechanical checks to CI
The generated review guide MUST split review checkpoints into **CI-Delegated Mechanical Checks** (schema validation, translations, glossary, roadmap, evidence, doc links, layer dependencies, leakage) and a **Human-Focused Review Checklist** (spec intent, Ubiquitous Language accuracy, business edge cases, design trade-offs, translation meaning).

#### Scenario: Guide separates CI-delegated items from human checklist
- **GIVEN** a generated `docs/reviews/<change>/guide.md`
- **WHEN** inspecting its review checkpoint section
- **THEN** both CI-delegated mechanical checks and human-focused review checklist headings are present

### Requirement: Explicit review guide CLI invocation
The CLI SHALL provide `ai-ddd review --write --change <name>` and `ai-ddd review guide --change <name>` (supporting `--base`, `--target`, and `--json`) and SHALL NOT auto-post to GitHub PR bodies. `ai-ddd review --help` MUST print review command usage.

#### Scenario: CLI writes review guide on explicit command
- **GIVEN** an active change named `sample-change`
- **WHEN** `ai-ddd review --write --change sample-change --target <dir>` or `ai-ddd review guide --change sample-change --target <dir>` runs
- **THEN** `docs/reviews/sample-change/guide.md` is created and the command exits with code 0
