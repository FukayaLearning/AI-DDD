---
id: ISS-0024-CHORE
status: proposed
category: TOOL
agreed: 2026-12-02
change: toolchain-doctor
source: https://github.com/FukayaLearning/AI-DDD/issues/24
title: Detect local verification toolchain gaps before CI
title_ja: ローカル検証のツールチェーン差を検出する
---

# ISS-0024-CHORE: Detect local verification toolchain gaps before CI

## Request
Eliminate the round-trip where verification passes locally and fails for the first time in CI.

## Problem
- In ISS-0017, because Go was not installed locally, `run-all.sh` invoked by `npm test` skipped the Go tests, and the failure only surfaced in CI (which has Go).
- `npm test` does not warn on skips and treats them as passing.
- Differences between the verification scope executed locally and in CI cause rework before review.

## Expected State
- Have `tests/run-all.mjs` detect missing language toolchains (node / go / python / rust / docker / playwright) and warn or fail.
- Support a `--require-all` flag to require that all toolchains are present.
- Provide `ai-ddd doctor` (or `npm run doctor`) to list prerequisite tools and their versions.
- Document in AGENTS.md / README how to run local verification with the same toolchain as CI.

## Parameters

* [x] 1. Whether to warn or fail on missing toolchains (warn by default, `--require-all` in CI): Option B (warn by default, `--require-all` fails in CI)
  * [ ] Option A: Always fail (Note: cannot run in some local environments and blocks development)
  * [x] Option B: Warn by default and fail with `--require-all` in CI (Recommended: balances local flexibility with CI completeness)
  * [ ] Option C: Always warn only (Note: skips can be missed in CI)
* [x] 2. Whether Docker is required or optional (varies by distribution): Option B (required only when distribution is `docker`)
  * [ ] Option A: Always required (Note: may not be needed for library distributions)
  * [x] Option B: Required only when distribution is `docker` (Recommended: requires only the prerequisites needed for the distribution form)
  * [ ] Option C: Optional (Note: leaves docker distribution verification incomplete)
* [x] 3. Whether to provide `doctor` as a CLI subcommand or an npm script: Option A (CLI subcommand `ai-ddd doctor`)
  * [x] Option A: CLI subcommand `ai-ddd doctor` (Recommended: consistent entry point alongside `init`/`verify`)
  * [ ] Option B: npm script only (Note: splits entry points between CLI users and npm users)
  * [ ] Option C: Do not implement (Note: leaves no way to check prerequisite tools)

## Source
- Origin: 2026-12-02 review-load review
- Agreed date: 2026-12-02
