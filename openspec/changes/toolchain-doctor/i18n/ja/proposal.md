<!-- ai-ddd-translation: source=../../proposal.md sha256=e4097d3c8f8bd01844db4155571f0fdf6bb2a39fcd11ceeec750f72091a76b20 locale=ja -->

# 提案
Issue: ISS-0024-CHORE

## 理由
ローカル環境に Go などのツールチェーンが不足している場合、`npm test` がその言語の検証を黙ってスキップして成功扱いにし、CI で初めて失敗が露呈する手戻りが発生する。

## 変更内容
- `src/doctor.js` を追加し、`node`・`go`・`python3`/`python`・`cargo`（Rust）・`docker`（`distribution === "docker"` の場合のみ必須、ISS-0024-CHORE#2 選択肢B）・`playwright` を検査する `inspectToolchains` を実装する。
- `src/cli.js` に CLI サブコマンド `ai-ddd doctor [--target <dir>] [--dist <docker|binary|library>] [--require-all] [--json]` を追加する（ISS-0024-CHORE#3 選択肢A）。
- `tests/run-all.mjs` を更新し、テスト実行前にツールチェーン検査を行い、既定は警告・`--require-all` 指定時は終了コード 1 で失敗させる（ISS-0024-CHORE#1 選択肢B）。
- `tests/doctor.test.mjs` を追加し、`tests/run-all.mjs` に組み込む。

## 影響範囲
- `src/doctor.js`（新規）
- `src/cli.js`
- `tests/run-all.mjs`、`tests/doctor.test.mjs`（新規）
- `docs/issues/ISS-0024-CHORE.md`、`docs/issues/ISS-0024-CHORE.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- 決定済みパラメーター:
  - ISS-0024-CHORE#1: 選択肢B（既定は警告、CI では `--require-all` で失敗させる）
  - ISS-0024-CHORE#2: 選択肢B（distribution が docker の場合のみ必須）
  - ISS-0024-CHORE#3: 選択肢A（CLI サブコマンド `ai-ddd doctor`）
