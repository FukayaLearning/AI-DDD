---
id: ISS-0024-CHORE
status: ready
category: TOOL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/24
title: Detect local verification toolchain gaps before CI
title_ja: ローカル検証のツールチェーン差を検出する
---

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

## 決定事項（推奨）
- 既定は警告、CI では `--require-all` で失敗させる。
- Docker は distribution が docker の場合のみ必須とする。
- `doctor` は CLI サブコマンドとして提供する。

## 未決
- [ ] 欠落を警告にするか失敗にするか（既定は警告、CI は `--require-all`）
- [ ] Docker 必須か任意か（distribution によって異なる）
- [ ] `doctor` を CLI サブコマンドにするか npm script にするか

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
