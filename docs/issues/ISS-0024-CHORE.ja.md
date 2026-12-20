<!-- ai-ddd-translation: source=ISS-0024-CHORE.md sha256=714d0b9a1d339e186f0e1780d0e9ada46bec51fe2f536fe3c03dae0269fc0eaf locale=ja -->

# ISS-0024-CHORE: ローカル検証のツールチェーン差を検出する

## 要求
ローカルで通った検証が CI で初めて落ちる往復をなくしたい。

## 課題
- ISS-0017 で、ローカルに Go がないため `npm test` の `run-all.sh` が Go テストをスキップし、CI（Go 入り）で初めて失敗が露呈した。
- `npm test` はスキップを警告せず、成功扱いにする。
- CI とローカルで実行される検証の範囲が異なることが、レビュー前の手戻りを生む。

## 期待する姿
- `tests/run-all.mjs` が言語ツールチェーン（node / go / python / rust / docker / playwright）の欠落を検出し、警告または失敗する。
- `--require-all` フラグで「すべてのツールチェーンが揃っていること」を必須にできる。
- `ai-ddd doctor`（または `npm run doctor`）で前提ツールとバージョンを一覧表示する。
- AGENTS.md / README に「CI と同じツールチェーンでローカル検証する」手順を記載する。

## パラメーター

* [x] 1. 欠落を警告にするか失敗にするか（既定は警告、CI は `--require-all`）: 選択肢B（既定は警告、CI では `--require-all` で失敗させる）
  * [ ] 選択肢A: 常に失敗させる(備考:ローカル環境によっては実行できず、開発が止まる)
  * [x] 選択肢B: 既定は警告、CI では `--require-all` で失敗させる(推奨:ローカルの柔軟性と CI の完全性を両立できるため)
  * [ ] 選択肢C: 常に警告に留める(備考:CI でスキップを見逃す)
* [x] 2. Docker 必須か任意か（distribution によって異なる）: 選択肢B（distribution が docker の場合のみ必須）
  * [ ] 選択肢A: 常に必須(備考:library 配布では不要な場合がある)
  * [x] 選択肢B: distribution が docker の場合のみ必須(推奨:配布形態に応じて必要な前提だけを要求できるため)
  * [ ] 選択肢C: 任意(備考:docker 配布の検証が不完全になる)
* [x] 3. `doctor` を CLI サブコマンドにするか npm script にするか: 選択肢A（CLI サブコマンド `ai-ddd doctor`）
  * [x] 選択肢A: CLI サブコマンド `ai-ddd doctor`(推奨:init/verify と同じ入口で一貫して使えるため)
  * [ ] 選択肢B: npm script のみ(備考:CLI 利用者と npm 利用者で入口が分かれる)
  * [ ] 選択肢C: 実装しない(備考:前提ツールの確認手段がない)

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
