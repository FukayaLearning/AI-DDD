---
id: ISS-0012-CHORE
status: ready
category: ARCH
agreed: 2026-11-30
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/12
title: Document the conversion procedure from requirements to requirements/specs and design for reproducibility
title_ja: 要求から要件・仕様、設計への変換手順を明文化し、再現性を担保する
---

# ISS-0012-CHORE: Document the conversion procedure from requirements to requirements/specs and design for reproducibility

## 要求

要求仕様（USDM で書かれた仕様）から、DDD を経由して実装までどう変換されたのかを、人間が再現できる形で追いたい。

## 課題

- 要求 > 課題 > 要件・仕様 > 設計 の層を区別する仕組みがない。要求の話か実装の話かを混ぜたまま会話が進行する。
- 要求から要件・仕様（`### Requirement: REQ-...`）への変換が暗黙で、誰がどう判断したかが記録されない。
- 詳細設計の置き場が決まっていない。現行 `design.md` は戦術 DDD と 4 層・C1 ガバナンスの技術設計に閉じており、要件と実装の中間（詳細設計）が欠けている。
- 変換が AI の解釈に依存しているため、別の環境や別の AI で同じ成果物が出る保証がない。

## 期待する姿

- 4 層のそれぞれについて、入力・出力・変換規則・人間が確認する点を明文化する。
- 変換規則を、機械で落ちる検査に落とす（`ai-ddd verify` / `trace --check` / `[verify]` タスクの証跡 の系譜に乗せる）。
- 詳細設計を新設するか、`design.md` の節として拡張するかを決定する。

## 関連する決定済みの方針

- `ISS-0010-FEATURE` の課題ID 体系と `ISS-0005-CHORE` の用語集が前提。
- 多言語版を持たせないことは AI 依存を意味し、再現性を損なう（`ISS-0011-CHORE`）。

## 未決

（2026-12-02 時点の推奨決定。実装時に見直す。）

- [x] 詳細設計の定義: **推奨 A**（`design.md` に「Detailed Design」節を追加し、契約・シグネチャ・エラー変換表・スキーマ・API を記載）
- [x] 要求 -> 要件・仕様 の変換: **推奨 B**（テンプレートで型を固定し、解釈・分割の残差を proposal/specs に明示）
- [x] 概念データモデルの位置: **推奨 A**（要件・仕様の直後、設計の前）
- [x] 変換の証跡: **推奨 B**（archive PR 1 点で人間確認し、AI の変換根拠を成果物に記録）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/12
- 合意日: 2026-11-30
