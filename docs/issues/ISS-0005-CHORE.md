---
id: ISS-0005-CHORE
status: proposed
category: DOC
agreed: 2026-11-30
change: project-glossary
source: https://github.com/FukayaLearning/AI-DDD/issues/5
title: Project glossary at docs/glossary.md
title_ja: ルート docs/glossary.md にプロジェクト用語集を新設する
---

# ISS-0005-CHORE: Project glossary at docs/glossary.md

## 要求

プロジェクト固有用語（USDM など）を一箇所から確認できるようにしたい。AI との会話で同じ用語確認の往復を繰り返したくない。

## 課題

- ルートの `openspec/specs/**/spec.md` で使われている `### Requirement: REQ-...` + `#### Scenario:` GIVEN/WHEN/THEN + SHALL/MUST という記法は、会話では USDM と呼ばれるが、リポジトリのどこにも定義がない。
- `docs/` 直下に用語集がない。
- `examples/*/docs/domain/ubiquitous-language.md` は境界づけられたコンテキスト内のドメイン用語集であり、USDM のようなプロジェクトのメタ用語を集める場所とは別物である。この 2 層の関係が明示されていない。

## 期待する姿

- `docs/glossary.md`（英語マスター）と `docs/glossary.ja.md`（日本語版）を新設する。
- メタ用語層（本リポジトリ固有）と BC ドメイン用語層（`docs/domain/ubiquitous-language.md`）の 2 層が存在することを明示し、どちらに何を載せるかを定義する。
- 最低限 USDM、要求／課題／要件・仕様／設計 の 4 層用語を収録する。

## パラメーター

GitHub Issue #5 の本文で人間が決定済み。

* [x] 1. 収録範囲: メタ用語 + DDD 戦術用語 + ツール名を節分けし、ドメイン固有名詞は除外する（選択肢C）
* [x] 2. `docs/domain/ubiquitous-language.md` との重複防止: glossary にドメイン語を載せず、UL を BC ドメイン用語の唯一の正とする（選択肢A）
* [x] 3. 用語の陳腐化検査: リンク・用語ID・必須用語・翻訳ハッシュの参照整合性のみ機械検査し、意味の妥当性は人間レビューに委ねる（選択肢B）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/5
- 合意日: 2026-11-30
