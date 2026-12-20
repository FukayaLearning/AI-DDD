---
id: ISS-0021-FEATURE
status: proposed
category: QUAL
agreed: 2026-12-02
change: spec-leakage-check
source: https://github.com/FukayaLearning/AI-DDD/issues/21
title: Mechanically detect implementation leakage in specifications
title_ja: 仕様の実装漏洩を機械検査する
---

# ISS-0021-FEATURE: Mechanically detect implementation leakage in specifications

## Request
Verify mechanically before review that specifications are written strictly in domain vocabulary and do not contain internal class names, error codes, framework names, or SQL/HTTP details.

## Problem
- The `ddd-schema` specification and templates forbid implementation leakage, but `ai-ddd verify` has no check for it.
- Reviewers have to read every specification to look for leakage.
- Leakage breaks consistency of domain vocabulary and blurs the mapping between the UL and code.

## Expected State
- Add a leakage check to `ai-ddd verify`.
- Examples of detection targets: internal CamelCase class names, `ERR_*` / `E_*` error codes, `Controller` / `Repository` / `Mapper` / `Gateway` / `DTO`, and technology names such as `SELECT` / `INSERT` / `HTTP` / `JSON` / `Playwright` / `React`.
- Allow configuring allowlists, denylists, and false-positive exclusions in project settings.
- Target only specification files (`openspec/specs/**/spec.md`, `specs/**` within changes); exclude `design.md`.
- On failure, report the file, line, and matched term.

## Parameters

* [ ] 1. Initial set of detection patterns and exclusion rules to avoid false positives on domain terms (e.g., `Order`)
  * [ ] Option A: Fixed patterns only (Note: causes false positives on project-specific domain terms)
  * [ ] Option B: Fixed patterns plus configurable allowlist/denylist (Recommended: lets projects exclude false positives and adopt the check incrementally)
  * [ ] Option C: Judge with an LLM (Note: non-deterministic and harms reproducibility)
* [ ] 2. Whether to also check Japanese translations (`spec.ja.md`)
  * [ ] Option A: Check the English base only (Recommended: avoids translation variance and keeps the check deterministic)
  * [ ] Option B: Check translations as well (Note: translation variance increases false positives)
* [ ] 3. How to handle leakage in existing specs (incremental adoption / bulk fix)
  * [ ] Option A: Fix all in bulk (Note: creates a large chore PR and temporarily increases review load)
  * [ ] Option B: Apply incrementally when specs are changed (Recommended: allows fixing during change review and spreads out the load)
  * [ ] Option C: Do not introduce the check (Note: leakage remains)

## Source
- Origin: 2026-12-02 review-load review
- Agreed date: 2026-12-02
