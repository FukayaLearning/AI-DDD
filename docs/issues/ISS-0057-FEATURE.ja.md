<!-- ai-ddd-translation: source=ISS-0057-FEATURE.md sha256=7b61069b5dacaab58568701161ea519db848d2673eb77edb5812e4890d9c9523 locale=ja -->

# ISS-0057-FEATURE: ループエンジニアリング向けにブランチ戦略とバッチブランチ例外を整理する

## 要求

AI が統合ブランチまで自動で作業・マージしつつ、必要な場面では `master` を人間の承認ゲートとして残せるブランチ戦略を定義する。また、EPIC/release のバッチブランチが複数の change を含めることを、通常の `1 PR = 1 change` の検査を弱めずに明示的に許可できるようにする。

## 課題

- `develop` に多数の change が蓄積すると、`develop -> master` を change 単位の PR に分割できなくなる。
- `pr-scope` は複数の OpenSpec change を含む PR を拒否するため、EPIC/release のバッチ PR には明示的で監査可能な例外が必要である。
- EPIC と release の違い、`develop` の使い方、branch protection が人間レビューを要求する状況で HOOTL が `master` へ自動マージする方法が不明確である。
- 現在のマージ後クローズ処理は後続 PR を `master` へ自動マージするため、厳格な人間ゲートと両立しない。

## 期待する姿

- `master` をリリース・合意ブランチとし、feature/hotfix/chore ブランチは1つの change を持ち、EPIC ブランチは関連 change をまとめ、release ブランチは対象リリース期間の change をまとめる。
- `develop` を残す場合もプレビュー・統合専用とし、change ごとの人間レビューにおける昇格元にはしない。
- EPIC/release のバッチブランチは、設定の許可リストと PR 側の明示的なバッチ指定により `1 PR = 1 change` の対象外にできる。通常 PR は厳格なまま保持し、他の検査はすべて実行する。
- HITL は change ごとの昇格、HOTL は EPIC/release のバッチレビュー、HOOTL の自動化と `master` 保護は明示的なポリシーに従う。
- 既存の CI とマージ後処理は、有効なレビューモードを尊重し、意図した人間ゲートを迂回しない。

## パラメーター

* [ ] 1. `develop` の役割
  * [ ] 選択肢A: プレビュー・統合専用にする、または廃止する。`master` への PR の head は feature/EPIC/release ブランチとする(推奨: バッチ差分を汚さず、蓄積による分割不能を避けられるため)
  * [ ] 選択肢B: GitFlow 型にする。`develop` を release ブランチの切り出し元とし、`release` を最終的な人間レビュー単位にする
  * [ ] 選択肢C: 現在の feature -> `develop` -> `master` を維持し、release 単位のバッチ PR を許可する
* [ ] 2. EPIC/release のバッチブランチを `pr-scope` の対象外にする方法
  * [ ] 選択肢A: 設定のブランチパターン許可リストと、PR 側の明示的なバッチ指定（ラベル等）を条件にし、対象 change 一覧は報告しつつ他の検査はすべて実行する(推奨: 例外を明示的かつ監査可能に保てるため)
  * [ ] 選択肢B: ブランチ名のパターンだけで判定する
  * [ ] 選択肢C: 汎用の `review:exception` ラベルと理由で許可する
* [ ] 3. EPIC と release の両方を使う場合の HOTL の最終人間レビュー単位
  * [ ] 選択肢A: `release` を最終単位とし、EPIC は内部の統合単位とする(推奨: 二重承認を避けられるため)
  * [ ] 選択肢B: EPIC を最終単位とし、release は承認済み EPIC を集めるだけにする
  * [ ] 選択肢C: 両方を独立に承認できるようにする
* [ ] 4. HOOTL の `master` マージと branch protection
  * [ ] 選択肢A: 厳格な自動ゲートと監査ログを条件に、HOOTL の自動マージを明示的に許可するポリシーを作る（推奨: HOOTL が `master` へ自動マージする必要がある場合）
  * [ ] 選択肢B: `master` は常に人間承認とし、HOOTL は別ブランチまで自動マージして人間が定期昇格する
  * [ ] 選択肢C: 全モードで `master` の保護を自動ゲート中心に緩める
* [ ] 5. マージ後の後続 PR の扱い
  * [ ] 選択肢A: モード別にする。HITL/HOTL は人間がマージし、HOOTL は自動マージを許可する(推奨: 人間ゲートを維持しつつ HOOTL の自律性を保てるため)
  * [ ] 選択肢B: 常に自動マージする
  * [ ] 選択肢C: 常に人間がマージする

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/57
- 推奨着手順: 5件中 2番目
- 依存先: #56
- 関連: #58, #59, #60
- 合意日: 2027-01-01
