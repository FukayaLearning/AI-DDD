---
id: ISS-0005-CHORE
status: ready
category: DOC
agreed: 2026-11-30
change:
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

## 未決

* [ ] 1. 収録範囲: USDM / 層語 / DDD 戦略戦術用語 / ツール・エージェント名 のどこまでを含めるか
  * [ ] 選択肢A: 全カテゴリを 1 ファイルに収録する(備考:用語集が大きくなり、BC ドメイン語との境界が曖昧になる)
  * [ ] 選択肢B: メタ用語のみを収録する(備考:DDD 戦術用語は design.md 側で確認が必要になる)
  * [ ] 選択肢C: メタ用語 + DDD 戦術用語 + ツール名を節分けし、ドメイン固有名詞は除外する(推奨:プラットフォームのメタ概念と DDD 戦術用語を 1 か所で確認でき、BC ドメイン語の二重管理を避けられるため)
* [ ] 2. `docs/domain/ubiquitous-language.md` との重複をどう防ぐか
  * [ ] 選択肢A: glossary にドメイン語を載せない(推奨:2 層の境界を固定し、UL を BC ドメイン語の唯一の正にできるため)
  * [ ] 選択肢B: UL が正で glossary からリンクする(備考:A と併用可能。リンク切れ検査が必要)
  * [ ] 選択肢C: 機械検査で重複を検出する(備考:意味の重複は検出できず、参照整合性に限られる)
* [ ] 3. 用語の陳腐化（実態との乖離）を機械検査するか、人間レビューに委ねるか
  * [ ] 選択肢A: 人間レビューのみに委ねる(備考:再現性がなく、見落としが起きうる)
  * [ ] 選択肢B: 参照整合性のみ機械検査する(推奨:リンク切れ・用語の存在は機械で落とせ、意味の妥当性は人間レビューに残せるため)
  * [ ] 選択肢C: LLM で意味検査する(備考:非決定的で再現性を損なう)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/5
- 合意日: 2026-11-30
