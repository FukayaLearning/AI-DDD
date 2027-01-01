<!-- ai-ddd-translation: source=ISS-0060-FEATURE.md sha256=6514335cab7696c186cea5f41803d59f5b5fcfc8f951e67714b90321ca8e7b51 locale=ja -->

# ISS-0060-FEATURE: HOOTLのSub-Issue起票と課題の流れの追跡を定義する

## 要求

HOOTL がどのように作業を作成・追跡するかを定義する。人間、または人間と AI の仕様調整が親となる目標・要求を定め、AI が運用中や親 Issue の解決中に見つけた不具合・追加課題を Sub-Issue として自動起票する。人間は change 一つ一つをレビューするのではなく、Issue の起票と消化の流れを観測する。

## 課題

- 現在の Issue ルールは GitHub Issue を人間が起票し、pre-issue を人間の指示で登録することを前提としており、HOOTL には来歴と親 Issue の紐づけを持つ AI 起票の Sub-Issue が必要である。
- AI が見つけた不具合や追加課題は、目標や親 Issue に紐づけて追跡可能にしなければならない。
- 親の EPIC/release 目標、change 単位の Issue、将来検討を区別し、`1 Issue = 1 Requirement = 1 Change` を崩さない必要がある。
- 人間は change ごとのレビューではなく、Issue の起票・消化状況を簡潔に確認できる必要がある。
- 現行の `issue-roadmap` 検査（`ai-ddd roadmap --check`）は `agreed` を `YYYY-MM-DD` 必須とし、未決パラメーターを持つ `status: ready` を `[Undecided Parameters]` で拒否するため、AI 起票の pre-issue には機械検査と衝突しないスキーマおよび遷移ルールが必要である。
- 重複排除や起票上限のない自動 Sub-Issue 起票は、自律ループ中に重複チケットや連鎖的な大量起票を引き起こす恐れがある。

## 期待する姿

- 親の GitHub Issue は、人間の要求、EPIC/release の目標、または Grill-me や OpenSpec の explore 系スキルによる人間と AI の仕様調整結果を表す。
- 将来検討は、優先順位が決まるまで GitHub Issue として残し、自動的に pre-issue や change にしない。
- AI は、運用中または親 Issue の解決中に見つけた不具合や追加課題を、親 Issue の下の Sub-Issue として起票する。各 Sub-Issue は出典・来歴・親 Issue のリンクを持つ。
- 着手する Sub-Issue は、AI の来歴と親情報を持つ pre-issue ファイルで表現できる。change 単位の pre-issue は引き続き OpenSpec change と 1:1 に対応する。
- 人間には、Issue の起票数、作業中、完了、ブロック中、例外をまとめたレポートを提供する。
- `issue-roadmap` スキーマと `roadmap --check` のルールに、AI 起票 pre-issue が人間の `agreed` とは別に委任開始日を記録する方法、および未決パラメーターの扱い（`ISS-0058` の暫定デフォルトとの接続）を明記する。
- Sub-Issue 起票時に既存の兄弟 Sub-Issue との重複チェックを行い、親 Issue・1ループあたりの起票上限に達した場合はエスカレーションする。

## パラメーター

* [x] 1. AI が自動で作成してよい Issue の範囲: 選択肢A（人間承認/調整済みの親 Issue 配下の Sub-Issue のみ）
  * [x] 選択肢A: 人間が承認または人間と仕様調整した親 Issue の下の Sub-Issue だけを AI が作る。トップレベルの Issue は人間が作る(推奨: 人間が定めた目標の境界を明確に保てるため)
  * [ ] 選択肢B: 運用中に見つけた問題について AI がトップレベルの Issue も作れるが、着手前に人間のトリアージを必須にする
  * [ ] 選択肢C: AI がすべての Issue を自由に作る
* [x] 2. AI が作った Sub-Issue のリポジトリ上の表現: 選択肢A（着手分のみ来歴・親情報付き pre-issue を作成し、将来検討は GitHub のみ）
  * [x] 選択肢A: 着手する Sub-Issue には来歴と親情報を持つ pre-issue を作り、将来検討は GitHub だけに置く(推奨: roadmap に実際の作業だけを反映しつつ将来の検討を残せるため)
  * [ ] 選択肢B: AI は GitHub の Sub-Issue だけを使い、人間が着手を決めたときに pre-issue を作る
  * [ ] 選択肢C: AI が作った Sub-Issue には pre-issue を作らない
* [x] 3. pre-issue の来歴の記録方法: 選択肢A（`origin` と `parent` の任意 front-matter フィールドを追加）
  * [x] 選択肢A: origin と parent の任意の front-matter フィールドを用意し、source/agreed 日の意味を Issue ルールに明記する(推奨: roadmap 検証と監査可能性を保てるため)
  * [ ] 選択肢B: Issue 本文にだけ来歴と親を書く
  * [ ] 選択肢C: 来歴のメタデータを別に持たない
* [x] 4. AI が作った pre-issue へ `agreed` と status を適用する方法: 選択肢A（`agreed` は人間合意用に残し、AI 委任開始日は別に記録）
  * [x] 選択肢A: `agreed` は人間の合意用に残し、AI による委任実行の開始日は別に記録する(推奨: AI の判断を人間の合意と誤表示しないため)
  * [ ] 選択肢B: AI が着手した日を `agreed` とする
  * [ ] 選択肢C: AI が作った pre-issue は `agreed` の対象外にする
* [x] 5. 親の EPIC/release Issue と change 単位の pre-issue の関係: 選択肢A（親 Issue は実行・グルーピング単位、子 pre-issue は change と 1:1 維持）
  * [x] 選択肢A: 親 Issue を実行・グルーピングの単位とし、子の pre-issue は change と 1:1 を保つ(推奨: `1 Issue = 1 Requirement = 1 Change` を維持できるため)
  * [ ] 選択肢B: EPIC/release 用の pre-issue が複数の change をまとめる
  * [ ] 選択肢C: リポジトリ上で親子関係を表現しない
* [x] 6. 人間向けの監視レポート: 選択肢A（Issue 起票・消化状況の要約と例外・リンク）
  * [x] 選択肢A: Issue の起票・消化状況の要約と例外・リンクを出す(推奨: HOOTL で人間が観測だけを担う役割に合うため)
  * [ ] 選択肢B: すべての change とレビューの完全な一覧を出す
  * [ ] 選択肢C: 生成レポートを出さず GitHub Issue 一覧だけを見る
* [x] 7. AI が作成する Sub-Issue の重複排除と起票上限: 選択肢A（既存兄弟確認による重複排除＋親/ループあたりの起票上限とエスカレーション）
  * [x] 選択肢A: 起票前に既存の兄弟 Sub-Issue を確認して重複を避け、親 Issue / 1ループあたりの起票上限を設けて到達時はエスカレーションする（推奨: 重複チケットと連鎖起票を防げるため）
  * [ ] 選択肢B: 重複排除のみ行い、上限は設けない
  * [ ] 選択肢C: 制限を設けない
* [x] 8. AI 起票 Sub-Issue の未決パラメーターと `roadmap --check` の整合: 選択肢A（非ブロッキング詳細は `ISS-0058` 暫定デフォルト/TODO で処理し、`ready` に未チェック残さない）
  * [x] 選択肢A: 非ブロッキングな外部詳細は `ISS-0058` の暫定デフォルト/TODO で処理し、`ready` 遷移時には未チェックのトップレベルパラメーターが残らないようにする（推奨: HOOTL を止めずに `roadmap --check` の厳格さを保てるため）
  * [ ] 選択肢B: AI 起票 Sub-Issue を `[Undecided Parameters]` の対象外にする
  * [ ] 選択肢C: パラメーターを持つ Sub-Issue は人間が決定するまで常に `hold` に留める

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/60
- 推奨着手順: 6件中 6番目（AI 駆動コアトラック。#56, #57, #19, #58, #59 の後）
- 依存先: #56, #57, #58, #59
- 関連: #18, #20
- 合意日: 2027-01-01
