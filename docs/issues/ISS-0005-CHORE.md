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

（2026-12-02 時点の推奨決定。実装時に見直す。）

- [x] 収録範囲: **推奨 C**（メタ用語 + DDD 戦術用語 + ツール・エージェント名を節分けし、ドメイン固有名詞は各 BC の UL に委ねる）
- [x] `docs/domain/ubiquitous-language.md` との重複: **推奨 A+B**（glossary にドメイン語を載せず、UL が正。参照整合性のみ機械検査）
- [x] 用語の陳腐化: **推奨 B**（リンク切れ・用語の存在など参照整合性のみ機械検査し、意味は人間レビューに委ねる）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/5
- 合意日: 2026-11-30
