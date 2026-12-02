---
id: ISS-0007-CHORE
status: ready
category: DOC
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/7
title: Add basic design artifacts (system spec, API, screens, data models, tables, external interfaces)
title_ja: 基本設計成果物（システム仕様書・API・画面・データモデル・テーブル・外部IF）を追加する
---

# ISS-0007-CHORE: Add basic design artifacts

## 要求

要求仕様（USDM）だけでは、第三者がこのシステムの仕様を理解できない。基本設計の必需品として、人間が読む設計書を揃えたい。

## 対象成果物

- システム仕様書（第三者にこのシステムの仕様を伝えるもの）
- API 仕様書（OpenAPI など標準形式）
- 画面仕様書（標準化された記法がほしい）
- 概念データモデル / 論理データモデル / 物理データモデル
- テーブル設計書
- 外部インターフェース仕様書

## 課題

これらが一切存在しない。現行スキーマ `schemas/ddd-driven/` の成果物は `proposal / specs / design / test-plan / tasks` の 5 段で、`design.md` は戦術 DDD と 4 層・C1 ガバナンスの技術設計に閉じており、人間向けの基本設計書がない。

## 設計方針の論点: 事前作成か、実装後の生成か

実装で確定させるもの（画面仕様書・API 仕様書）があるが、すべてではない。成果物ごとに分ける必要がある。

| 成果物 | 実装から生成 | 事前作成 | 生成する場合のソース |
| :-- | :-- | :-- | :-- |
| 画面仕様書 | 有望 | - | `presentation/views/` + `presentation/i18n/` |
| API 仕様書 | 有望 | - | `presentation/controllers/` |
| 概念データモデル | 不向き | 本命 | ドメイン用語・集約境界からのみ導出、実装非依存 |
| 論理データモデル | 中間 | 中間 | `domain/` の集約/VO 定義 |
| 物理データモデル / テーブル設計書 | 有望 | - | `infrastructure/mappers/` + `drivers/` |
| 外部インターフェース仕様書 | 有望 | 補助 | `application/ports/` + `infrastructure/gateways/` |
| システム仕様書 | 不向き | 本命 | 要求・要件・仕様（USDM）の再構成 |

## 未決

（2026-12-02 時点の推奨決定。実装時に見直す。）

- [x] 上表の各行の生成 / 事前: **推奨 C**（概念データモデル・システム仕様は事前、API・画面・物理/テーブル・外部IFは実装後生成、論理データモデルは設計時＋実装後検証）
- [x] 生成する段階: **推奨 B**（明示コマンド＋CI 鮮度検査。archive 時に自動生成しない）
- [x] 画面仕様書の記法: **推奨 B**（画面ID・目的・表示項目・操作・状態・エラー・ロケールの独自表形式）
- [x] 生成物の陳腐化検査: **推奨 B**（生成物は再生成 diff、手書きは参照整合性を検査。`docs/design/generated/` と `docs/design/` を分離）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/7
- 合意日: 2026-11-30
