<!-- ai-ddd-translation: source=ISS-0060-FEATURE.md sha256=d02d04823c024c4ef37380bb1c1737cd77cd50ebf0956baa9b89cfb9129b3c68 locale=ja -->

# ISS-0060-FEATURE: HOOTLのSub-Issue起票と課題の流れの追跡を定義する

## 要求

HOOTL がどのように作業を作成・追跡するかを定義する。人間、または人間と AI の仕様調整が親となる目標・要求を定め、AI が運用中や親 Issue の解決中に見つけた不具合・追加課題を Sub-Issue として自動起票する。人間は change 一つ一つをレビューするのではなく、Issue の起票と消化の流れを観測する。

## 課題

- 現在の Issue ルールは GitHub Issue を人間が起票し、pre-issue を人間の指示で登録することを前提としており、HOOTL には来歴と親 Issue の紐づけを持つ AI 起票の Sub-Issue が必要である。
- AI が見つけた不具合や追加課題は、目標や親 Issue に紐づけて追跡可能にしなければならない。
- 親の EPIC/release 目標、change 単位の Issue、将来検討を区別し、`1 Issue = 1 Requirement = 1 Change` を崩さない必要がある。
- 人間は change ごとのレビューではなく、Issue の起票・消化状況を簡潔に確認できる必要がある。

## 期待する姿

- 親の GitHub Issue は、人間の要求、EPIC/release の目標、または Grill-me や OpenSpec の explore 系スキルによる人間と AI の仕様調整結果を表す。
- 将来検討は、優先順位が決まるまで GitHub Issue として残し、自動的に pre-issue や change にしない。
- AI は、運用中または親 Issue の解決中に見つけた不具合や追加課題を、親 Issue の下の Sub-Issue として起票する。各 Sub-Issue は出典・来歴・親 Issue のリンクを持つ。
- 着手する Sub-Issue は、AI の来歴と親情報を持つ pre-issue ファイルで表現できる。change 単位の pre-issue は引き続き OpenSpec change と 1:1 に対応する。
- 人間には、Issue の起票数、作業中、完了、ブロック中、例外をまとめたレポートを提供する。

## パラメーター

* [ ] 1. AI が自動で作成してよい Issue の範囲
  * [ ] 選択肢A: 人間が承認または人間と仕様調整した親 Issue の下の Sub-Issue だけを AI が作る。トップレベルの Issue は人間が作る(推奨: 人間が定めた目標の境界を明確に保てるため)
  * [ ] 選択肢B: 運用中に見つけた問題について AI がトップレベルの Issue も作れるが、着手前に人間のトリアージを必須にする
  * [ ] 選択肢C: AI がすべての Issue を自由に作る
* [ ] 2. AI が作った Sub-Issue のリポジトリ上の表現
  * [ ] 選択肢A: 着手する Sub-Issue には来歴と親情報を持つ pre-issue を作り、将来検討は GitHub だけに置く(推奨: roadmap に実際の作業だけを反映しつつ将来の検討を残せるため)
  * [ ] 選択肢B: AI は GitHub の Sub-Issue だけを使い、人間が着手を決めたときに pre-issue を作る
  * [ ] 選択肢C: AI が作った Sub-Issue には pre-issue を作らない
* [ ] 3. pre-issue の来歴の記録方法
  * [ ] 選択肢A: origin と parent の任意の front-matter フィールドを用意し、source/agreed 日の意味を Issue ルールに明記する(推奨: roadmap 検証と監査可能性を保てるため)
  * [ ] 選択肢B: Issue 本文にだけ来歴と親を書く
  * [ ] 選択肢C: 来歴のメタデータを別に持たない
* [ ] 4. AI が作った pre-issue へ `agreed` と status を適用する方法
  * [ ] 選択肢A: `agreed` は人間の合意用に残し、AI による委任実行の開始日は別に記録する(推奨: AI の判断を人間の合意と誤表示しないため)
  * [ ] 選択肢B: AI が着手した日を `agreed` とする
  * [ ] 選択肢C: AI が作った pre-issue は `agreed` の対象外にする
* [ ] 5. 親の EPIC/release Issue と change 単位の pre-issue の関係
  * [ ] 選択肢A: 親 Issue を実行・グルーピングの単位とし、子の pre-issue は change と 1:1 を保つ(推奨: `1 Issue = 1 Requirement = 1 Change` を維持できるため)
  * [ ] 選択肢B: EPIC/release 用の pre-issue が複数の change をまとめる
  * [ ] 選択肢C: リポジトリ上で親子関係を表現しない
* [ ] 6. 人間向けの監視レポート
  * [ ] 選択肢A: Issue の起票・消化状況の要約と例外・リンクを出す(推奨: HOOTL で人間が観測だけを担う役割に合うため)
  * [ ] 選択肢B: すべての change とレビューの完全な一覧を出す
  * [ ] 選択肢C: 生成レポートを出さず GitHub Issue 一覧だけを見る

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/60
- 推奨着手順: 5件中 5番目
- 依存先: #56, #57, #59
- 関連: #58
- 合意日: 2027-01-01
