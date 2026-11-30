---
id: ISS-0017-HOTFIX
status: review
category: BUG
agreed: 2026-12-01
change: pre-review-sync
source: https://github.com/FukayaLearning/AI-DDD/issues/17
title: Fix Go test failures (inverted assertion and composite literal)
title_ja: Go テストの失敗（アサーション反転と構文）を修正する
---

# ISS-0017-HOTFIX: Fix Go test failures (inverted assertion and composite literal)

## 要求

CI で Go リファレンス実装のテストが失敗する状態を解消したい。

## 課題

- `TestUT_ORD_061_InventoryReleaseResponses` は、`http://inv/reserve` から派生した release エンドポイントで成功することを期待しているが、条件が `if ...Ok { t.Fatalf(...) }` と反転している。
- `order_test.go:183` の `domainorder.Order{}.TotalAmount()` は、`if` 条件内の複合リテラルが Go の構文として不正で、`expected ';', found '.'` になる。`(domainorder.Order{}).TotalAmount()` と括弧が必要。
- ローカルでは `go` が無く `run-all.sh` が Go テストをスキップするため、`npm test` では検出されなかった。
- PR #16 の CI（Go 入り）で初めて露呈した。

## 期待する姿

- `TestUT_ORD_061` の条件を `if !...Ok` に修正する。
- `order_test.go:183` を `(domainorder.Order{}).TotalAmount()` に修正する。
- CI の Go テストと C1 カバレッジが通る。

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/17
- 合意日: 2026-12-01
