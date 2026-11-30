---
id: ISS-0017-HOTFIX
status: review
category: BUG
agreed: 2026-12-01
change: pre-review-sync
source: https://github.com/FukayaLearning/AI-DDD/issues/17
title: Fix inverted Go release assertion in TestUT_ORD_061
title_ja: Go の TestUT_ORD_061 のアサーション反転を修正する
---

# ISS-0017-HOTFIX: Fix inverted Go release assertion in TestUT_ORD_061

## 要求

CI で Go リファレンス実装の `TestUT_ORD_061_InventoryReleaseResponses` が失敗する状態を解消したい。

## 課題

- `examples/go/internal/infrastructure/gateways/inventory/inventory_gateway_test.go` の `TestUT_ORD_061` は、`http://inv/reserve` から派生した release エンドポイントで成功することを期待しているが、条件が `if ...Ok { t.Fatalf(...) }` と反転している。
- ローカルでは `go` が無く `run-all.sh` が Go テストをスキップするため、`npm test` では検出されなかった。
- PR #16 の CI（Go 入り）で初めて露呈した。

## 期待する姿

- 条件を `if !...Ok { t.Fatalf(...) }` に修正し、CI の Go テストが通る。

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/17
- 合意日: 2026-12-01
