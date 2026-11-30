---
id: ISS-0017-HOTFIX
status: review
category: BUG
agreed: 2026-12-01
change: pre-review-sync
source: https://github.com/FukayaLearning/AI-DDD/issues/17
title: Fix Go test failures and C1 coverage gap
title_ja: Go テストの失敗と C1 カバレッジの欠落を修正する
---

# ISS-0017-HOTFIX: Fix Go test failures and C1 coverage gap

## 要求

CI で Go リファレンス実装のテストと C1 カバレッジが失敗する状態を解消したい。

## 課題

- `TestUT_ORD_061_InventoryReleaseResponses` のアサーション反転。
- `order_test.go:183` の複合リテラル構文（`if` 条件内の `Order{}.TotalAmount()` に括弧が必要）。
- `ConfirmOrder` の `if !totalRes.Ok` 分岐が到達不能で、C1 カバレッジが 99.8% になる（`return domainFailure(*totalRes.Error)` が未カバー）。`Confirm` 遷移が明細を保証するため、`TotalAmount` は常に Ok。
- ローカルでは `go` が無く `run-all.sh` が Go テストをスキップするため、`npm test` では検出されなかった。
- PR #16 の CI（Go 入り）で初めて露呈した。

## 期待する姿

- `TestUT_ORD_061` の条件を `if !...Ok` に修正する。
- `order_test.go:183` を `(domainorder.Order{}).TotalAmount()` に修正する。
- `ConfirmOrder` の到達不能な `totalRes` 失敗分岐を削除し、C1 カバレッジ 100% にする。

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/17
- 合意日: 2026-12-01
