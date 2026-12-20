---
id: ISS-0017-HOTFIX
status: done
category: BUG
agreed: 2026-12-01
change: pre-review-sync
source: https://github.com/FukayaLearning/AI-DDD/issues/17
title: Fix Go test failures and C1 coverage gap
title_ja: Go テストの失敗と C1 カバレッジの欠落を修正する
---

# ISS-0017-HOTFIX: Fix Go test failures and C1 coverage gap

## Request

Resolve the Go reference implementation test and C1 coverage failures in CI.

## Problem

- Inverted assertion in `TestUT_ORD_061_InventoryReleaseResponses`.
- Composite literal syntax at `order_test.go:183` (`Order{}.TotalAmount()` inside an `if` condition requires parentheses).
- The `if !totalRes.Ok` branch in `ConfirmOrder` is unreachable, bringing C1 coverage down to 99.8% (`return domainFailure(*totalRes.Error)` is uncovered). Because the `Confirm` transition guarantees line items, `TotalAmount` is always Ok.
- Because `go` is not installed locally and `run-all.sh` skips Go tests, `npm test` did not detect these issues.
- First surfaced in PR #16 CI (which includes Go).

## Expected Outcome

- Fix the condition in `TestUT_ORD_061` to `if !...Ok`.
- Fix `order_test.go:183` to `(domainorder.Order{}).TotalAmount()`.
- Remove the unreachable `totalRes` failure branch in `ConfirmOrder` to reach 100% C1 coverage.

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/17
- Agreed: 2026-12-01
