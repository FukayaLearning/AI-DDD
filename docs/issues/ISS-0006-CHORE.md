---
id: ISS-0006-CHORE
status: proposed
category: DOC
agreed: 2026-11-30
change: document-concept
source: https://github.com/FukayaLearning/AI-DDD/issues/6
title: Document the AI-DDD concept in docs/concept.md
title_ja: AI-DDD のコンセプトを docs/concept.md にまとめる
---

# ISS-0006-CHORE: Document the AI-DDD concept in docs/concept.md

## 要求

AI-DDD の考え方を、ソフトウェア工学者にわかりやすく伝える文書がほしい。README の機能一覧だけでは設計思想が伝わらない。

## 課題

設計思想（なぜ 5 段階か、なぜ C1 100% か、なぜ人間レビューを archive 後に集約するのか）が `README.md` の機能記述と `skills/ddd-workflow/SKILL.md` の制約リストに分散し、意図が追えない。

## 期待する姿

`docs/concept.md`（英語マスター）と `docs/concept.ja.md`（日本語版）に、少なくとも以下をまとめる。

1. **主目的**: AI の効率化ではなく、人間のレビューコストを削減することが主目的であること
2. **層の整理**: 要求 > 課題 > 要件・仕様 > 設計 を区別し、上位から下位へ下りる流れ
3. **課題ID とロードマップ**: Issue は確定前の想法、確定したらリポジトリで課題ID を採番して管理する住み分け
4. **人間レビューの位置**: apply -> archive 完了後のプルリクエスト 1 点に集約し、ベースブランチへのマージを合意ゲートとする
5. **差し戻しの原則**: 作業を取り消さず、後続の変更と修正プルリクエストで前に進ませる
6. **プロトタイプ駆動**: 検証済み実物から仕様を作るため、コストをかけてもアイデアとの齟齬を構造的に消す

## パラメーター

* [x] 1. `README.md` と `docs/concept.md` の役割分担: README=How、concept=Why とし、README から concept へリンクする（選択肢A）
  * [x] 選択肢A: README=How、concept=Why とし、README から concept へリンクする(推奨:README は入口、concept は評価者が手法の妥当性を判断する材料になるため)
  * [ ] 選択肢B: README に統合する(備考:文書が肥大化し、評価者と利用者の関心が混ざる)
  * [ ] 選択肢C: 独立サイトにする(備考:リポジトリ外の管理になり、陳腐化しやすい)
* [x] 2. 読者像: 評価者（ソフトウェア工学者）を主対象にする（選択肢A）
  * [x] 選択肢A: 評価者（ソフトウェア工学者）を主対象にする(推奨:要求が「ソフトウェア工学者にわかりやすく伝える」ため)
  * [ ] 選択肢B: 新規利用者を主対象にする(備考:README と重複しやすい)
  * [ ] 選択肢C: 維持メンテナを主対象にする(備考:AGENTS/skills と重複しやすい)
* [x] 3. `examples/*` の説明: 実証として 1 節に留め、詳細は `examples/*/README` へ委譲する（選択肢A）
  * [x] 選択肢A: 実証として 1 節に留め、詳細は `examples/*/README` へ委譲する(推奨:本書の焦点がぼけず、コードの陳腐化に追随する必要も減るため)
  * [ ] 選択肢B: 4 言語の実装詳細をすべて含める(備考:本書が肥大化し、コードの陳腐化に追随する必要がある)
  * [ ] 選択肢C: 含めない(備考:手法の実証が伝わらない)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/6
- 合意日: 2026-11-30
