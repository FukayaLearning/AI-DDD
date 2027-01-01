---
id: ISS-0058-FEATURE
status: hold
category: QUAL
agreed: 2027-01-01
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/58
title: "Allow AI development loops to continue with configurable provisional external specifications"
title_ja: "外部仕様の暫定設定によりAI開発ループが人間待ちで止まらないようにする"
---

# ISS-0058-FEATURE: Allow AI development loops to continue with configurable provisional external specifications

## Request

Define how AI proceeds when an external, user-visible specification is not yet decided: use a provisional default that can be changed through environment variables or configuration files after release, record the open decision as a TODO, and reflect the human's later specification adjustment without stopping the development loop.

## Problem

- If AI waits for a human to decide every user-facing message or other external specification, the development loop stops.
- Hardcoding provisional values forces code, test, and deployment changes when the human later decides the wording or behavior.
- Internal decisions (for example, HTTP status semantics and maintenance error messages) can be made by AI, while external user-visible decisions need a human-review path and traceability.
- There is no standard place or format to record provisional decisions and later specification adjustments.

## Expected State

- Decisions are classified as internal (AI decides), external/deferrable (provisional default plus runtime configuration plus TODO), or blocking (escalate while continuing independent work).
- External provisional values are not hardcoded; they use environment variables or configuration files with documented defaults and precedence.
- Tests cover both the default and configuration override; reports list each TODO, provisional value, configuration key, and review trigger.
- A human specification adjustment updates configuration/specification and, when the observable contract changes, proceeds as a follow-up change without rewriting history.
- AI does not stop on non-blocking TODOs; only irreversible, high-risk, or conflicting decisions require escalation.

## Parameters

* [ ] 1. Configuration precedence
  * [ ] Option A: Environment variable > configuration file > built-in default (Recommended: standard deploy-time override with a safe fallback)
  * [ ] Option B: Configuration file only
  * [ ] Option C: Environment variable only
* [ ] 2. Where provisional decisions and TODOs are recorded
  * [ ] Option A: In the change/report artifacts with stable TODO IDs and configuration keys (Recommended: local to the work and reviewable)
  * [ ] Option B: In GitHub Issues/Sub-Issues only
  * [ ] Option C: In a repository-wide TODO registry
* [ ] 3. When configuration changes take effect
  * [ ] Option A: At process startup; post-release changes apply on restart/redeploy (Recommended: simple and predictable)
  * [ ] Option B: Reload dynamically at runtime
  * [ ] Option C: Require a rebuild/release for every change
* [ ] 4. What constitutes a blocking decision
  * [ ] Option A: Irreversible data changes, security/legal constraints, or conflicting specifications (Recommended: narrow, explicit escalation rules)
  * [ ] Option B: Any external-facing decision
  * [ ] Option C: Any decision touching production configuration
* [ ] 5. How human specification adjustments are reflected
  * [ ] Option A: Configuration/specification update plus a follow-up OpenSpec change only when the contract changes (Recommended: completes work without redesign while preserving traceability)
  * [ ] Option B: Always open a new change
  * [ ] Option C: Direct edit without OpenSpec when only a value changes

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/58
- Recommended order: 3 of 5
- Depends on: #56
- Related: #57, #59, #60
- Agreed date: 2027-01-01
