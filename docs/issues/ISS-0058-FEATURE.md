---
id: ISS-0058-FEATURE
status: proposed
category: QUAL
agreed: 2027-01-01
change: provisional-external-specifications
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
- It is unclear which requirements apply to AI-DDD platform skills/templates/examples versus generated application runtime configuration.
- Existing `presentation/i18n/` catalogs (`APP_LOCALE`) already manage user-facing UI text; introducing separate env vars for provisional copy risks duplicate sources of truth.
- Under `spec-leakage` rules, writing env var names or config file formats directly into `spec.md` causes specification leakage.
- Without a cleanup lifecycle, provisional configuration keys accumulate indefinitely after humans finalize specifications.

## Expected State

- Decisions are classified as internal (AI decides), external/deferrable (provisional default plus runtime configuration plus TODO), or blocking (escalate while continuing independent work).
- External provisional values are not hardcoded; they use environment variables or configuration files with documented defaults and precedence.
- Tests cover both the default and configuration override; reports list each TODO, provisional value, configuration key, and review trigger.
- A human specification adjustment updates configuration/specification and, when the observable contract changes, proceeds as a follow-up change without rewriting history.
- AI does not stop on non-blocking TODOs; only irreversible, high-risk, or conflicting decisions require escalation.
- Scope is clearly separated between AI-DDD platform conventions/templates/examples and generated application runtime configuration.
- `presentation/i18n/` remains cleanly delineated from behavioral environment/configuration keys so UI copy is not duplicated.
- `spec-leakage` compliance is preserved: `spec.md` describes only observable configurable behavior and default outcomes, while env var names, config keys, and precedence are documented in `design.md` and reports.
- Once a human finalizes a provisional specification, a defined cleanup step either promotes the key to permanent configuration or retires it in favor of fixed spec/i18n values.

## Parameters

* [x] 1. Configuration precedence: Option A (environment variable > configuration file > built-in default)
  * [x] Option A: Environment variable > configuration file > built-in default (Recommended: standard deploy-time override with a safe fallback)
  * [ ] Option B: Configuration file only
  * [ ] Option C: Environment variable only
* [x] 2. Where provisional decisions and TODOs are recorded: Option A (change/report artifacts with stable TODO IDs and config keys)
  * [x] Option A: In the change/report artifacts with stable TODO IDs and configuration keys (Recommended: local to the work and reviewable)
  * [ ] Option B: In GitHub Issues/Sub-Issues only
  * [ ] Option C: In a repository-wide TODO registry
* [x] 3. When configuration changes take effect: Option A (at process startup; post-release changes apply on restart/redeploy)
  * [x] Option A: At process startup; post-release changes apply on restart/redeploy (Recommended: simple and predictable)
  * [ ] Option B: Reload dynamically at runtime
  * [ ] Option C: Require a rebuild/release for every change
* [x] 4. What constitutes a blocking decision: Option A (irreversible data changes, security/legal constraints, or conflicting specs)
  * [x] Option A: Irreversible data changes, security/legal constraints, or conflicting specifications (Recommended: narrow, explicit escalation rules)
  * [ ] Option B: Any external-facing decision
  * [ ] Option C: Any decision touching production configuration
* [x] 5. How human specification adjustments are reflected: Option A (config/spec update + follow-up OpenSpec change only when contract changes)
  * [x] Option A: Configuration/specification update plus a follow-up OpenSpec change only when the contract changes (Recommended: completes work without redesign while preserving traceability)
  * [ ] Option B: Always open a new change
  * [ ] Option C: Direct edit without OpenSpec when only a value changes (Note: conflicts with `AGENTS.md` unless explicitly opted out)
* [x] 6. Boundary with existing `presentation/i18n/` catalogs: Option A (`presentation/i18n/` for UI copy with TODOs; env/config for behavioral params)
  * [x] Option A: Keep `presentation/i18n/` as the source of truth for UI copy with TODO-tracked provisional entries, and reserve env/config overrides for behavioral thresholds, feature flags, and external contract parameters (Recommended: avoids duplicate sources of truth)
  * [ ] Option B: Allow env override for all provisional UI copy as well
  * [ ] Option C: Introduce a separate config layer independent of i18n
* [x] 7. Lifecycle and cleanup of provisional configuration keys after human decision: Option A (explicitly keep as permanent config or promote to fixed spec/i18n and retire key)
  * [x] Option A: When finalized, explicitly choose to keep as permanent config or promote to fixed spec/i18n and retire the provisional key while closing the TODO (Recommended: prevents unbounded config-key sprawl)
  * [ ] Option B: Keep all provisional keys permanently
  * [ ] Option C: Always remove provisional keys after decision

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/58
- Recommended order: 4 of 6 (AI-driven core track; after #56, #57, #19)
- Depends on: #56
- Related: #57, #59, #60
- Agreed date: 2027-01-01
