<!-- ai-ddd-translation: source=ISS-0057-FEATURE.md sha256=0b84ada2b4cd4726bd1916bc9c7b8bc98c35d11080a3b5d2ae2acfcd3e951f02 locale=ja -->

# ISS-0057-FEATURE: ループエンジニアリング向けにブランチ戦略とバッチブランチ例外を整理する

## 要求

AI が統合ブランチまで自動で作業・マージしつつ、必要な場面では `master` を人間の承認ゲートとして残せるブランチ戦略を定義する。また、EPIC/release のバッチブランチが複数の change を含めることを、通常の `1 PR = 1 change` の検査を弱めずに明示的に許可できるようにする。

## 課題

- `develop` に多数の change が蓄積すると、`develop -> master` を change 単位の PR に分割できなくなる。
- `pr-scope` は複数の OpenSpec change を含む PR を拒否するため、EPIC/release のバッチ PR には明示的で監査可能な例外が必要である。
- EPIC と release の違い、`develop` の使い方、branch protection が人間レビューを要求する状況で HOOTL が `master` へ自動マージする方法が不明確である。
- 現在のマージ後クローズ処理は後続 PR を `master` へ自動マージするため、厳格な人間ゲートと両立しない。
- 製品機能としては `master` 固定ではなく、`ISS-0009-FEATURE` で導入する設定上のベースブランチ（`master` / `main` 等）を参照するべきである。
- `ISS-0009-FEATURE` のとおりソロ運用では GitHub の required approvals を強制できないため、ブランチ保護とマージアクター追跡はソロ運用とチーム運用の双方で整合させる必要がある。
- 複数 change を含むバッチ PR がマージされると、`post-merge-close` の後続 PR（`chore/close-issue-pr-<N>`）自体が複数 change を同時にアーカイブするため、明示的な扱いがなければ `pr-scope` で拒否される。
- バッチ PR は `PR Size Warning` 閾値（50ファイル / 2000行）を超えやすく、また HOTL 統合時の `openspec sync` のタイミングが未定義である。

## 期待する姿

- `master` をリリース・合意ブランチとし、feature/hotfix/chore ブランチは1つの change を持ち、EPIC ブランチは関連 change をまとめ、release ブランチは対象リリース期間の change をまとめる。
- `develop` を残す場合もプレビュー・統合専用とし、change ごとの人間レビューにおける昇格元にはしない。
- EPIC/release のバッチブランチは、設定の許可リストと PR 側の明示的なバッチ指定により `1 PR = 1 change` の対象外にできる。通常 PR は厳格なまま保持し、他の検査はすべて実行する。
- HITL は change ごとの昇格、HOTL は EPIC/release のバッチレビュー、HOOTL の自動化と `master` 保護は明示的なポリシーに従う。
- 既存の CI とマージ後処理は、有効なレビューモードを尊重し、意図した人間ゲートを迂回しない。
- 製品ルールは `master` 固定ではなく設定上のベースブランチ（`ISS-0009-FEATURE` と整合）を参照し、ソロ運用（追加承認者なし）とチーム運用の双方で成立するポリシーを定義する。
- マージ済みバッチ PR から複数 change をアーカイブする `post-merge-close` 後続 PR（`chore/close-issue-pr-<N>`）が、明示的かつ監査可能なルールのもとで `pr-scope` を通過する。
- バッチ PR のサイズ警告の扱いと、HOTL の複数 change 統合時の `openspec sync` のタイミングが明示されている。
- パラメーター4を HOOTL のベースブランチ自動マージ権限に関する唯一の正（Single Source of Truth）とし、`ISS-0059-FEATURE` から参照する。

## パラメーター

* [x] 1. `develop` の役割: 選択肢B（GitFlow 型。`develop` を release の切り出し元とし、`release` を最終人間レビュー単位にする）
  * [ ] 選択肢A: プレビュー・統合専用にする、または廃止する。`master` への PR の head は feature/EPIC/release ブランチとする(推奨: バッチ差分を汚さず、蓄積による分割不能を避けられるため)
  * [x] 選択肢B: GitFlow 型にする。`develop` を release ブランチの切り出し元とし、`release` を最終的な人間レビュー単位にする
  * [ ] 選択肢C: 現在の feature -> `develop` -> `master` を維持し、release 単位のバッチ PR を許可する
* [x] 2. EPIC/release のバッチブランチを `pr-scope` の対象外にする方法: 選択肢A（設定許可リスト＋PR 側の明示的バッチ指定）
  * [x] 選択肢A: 設定のブランチパターン許可リストと、PR 側の明示的なバッチ指定（ラベル等）を条件にし、対象 change 一覧は報告しつつ他の検査はすべて実行する(推奨: 例外を明示的かつ監査可能に保てるため)
  * [ ] 選択肢B: ブランチ名のパターンだけで判定する
  * [ ] 選択肢C: 汎用の `review:exception` ラベルと理由で許可する
* [x] 3. EPIC と release の両方を使う場合の HOTL の最終人間レビュー単位: 選択肢A（`release` を最終単位とし、EPIC は内部統合単位）
  * [x] 選択肢A: `release` を最終単位とし、EPIC は内部の統合単位とする(推奨: 二重承認を避けられるため)
  * [ ] 選択肢B: EPIC を最終単位とし、release は承認済み EPIC を集めるだけにする
  * [ ] 選択肢C: 両方を独立に承認できるようにする
* [x] 4. HOOTL の `master` マージと branch protection（唯一の正。`ISS-0059` から参照）: 選択肢A（厳格な自動ゲートと監査ログを条件に自動マージを明示許可）
  * [x] 選択肢A: 厳格な自動ゲートと監査ログを条件に、HOOTL の自動マージを明示的に許可するポリシーを作る（推奨: HOOTL が `master` へ自動マージする必要がある場合）
  * [ ] 選択肢B: `master` は常に人間承認とし、HOOTL は別ブランチまで自動マージして人間が定期昇格する
  * [ ] 選択肢C: 全モードで `master` の保護を自動ゲート中心に緩める
* [x] 5. マージ後の後続 PR の扱い: 選択肢A（モード別。HITL/HOTL は人間マージ、HOOTL は自動マージ許可）
  * [x] 選択肢A: モード別にする。HITL/HOTL は人間がマージし、HOOTL は自動マージを許可する(推奨: 人間ゲートを維持しつつ HOOTL の自律性を保てるため)
  * [ ] 選択肢B: 常に自動マージする
  * [ ] 選択肢C: 常に人間がマージする
* [x] 6. 複数 change をアーカイブする `post-merge-close` 後続 PR とバッチ PR サイズ警告の扱い: 選択肢A（監査済み `chore/close-issue-*` を許可し、サイズ指標は情報サマリー報告）
  * [x] 選択肢A: 監査済みの `chore/close-issue-*` による複数 change アーカイブ PR を `pr-scope` で許可し、バッチ PR のサイズ指標は情報サマリーとして報告する（推奨: マージ後クローズ PR の失敗を防ぎつつ可視性を保てるため）
  * [ ] 選択肢B: 後続 PR ごとに手動で `review:exception` を付与する
  * [ ] 選択肢C: 後続 PR を change ごとに分割する
* [x] 7. HOTL の複数 change 統合時における `openspec sync` のタイミング: 選択肢A（各 feature を EPIC/release へマージする前に実行）
  * [x] 選択肢A: 各 feature を EPIC/release へマージする前に `openspec sync` を実行し、仕様コンフリクトを段階的に解消する（推奨: コンフリクトを小さく追跡可能に保てるため）
  * [ ] 選択肢B: バッチ完了時にまとめて1回 `openspec sync` を実行する
  * [ ] 選択肢C: 中間では sync せず、ベースブランチへのマージ時のみアーカイブする

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/57
- 推奨着手順: 6件中 2番目（AI 駆動コアトラック。ベースブランチとソロ保護方針を #9 と整合）
- 依存先: #56
- 関連: #9, #19, #58, #59, #60
- 合意日: 2027-01-01
