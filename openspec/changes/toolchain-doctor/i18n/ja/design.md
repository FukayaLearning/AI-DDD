<!-- ai-ddd-translation: source=../../design.md sha256=5a9052ea0ca2c58f0df6345ca6098f43f413e98dc25ed42bde97dc4d68433a0f locale=ja -->

# 設計

## `src/doctor.js` モジュール
- 検査対象: `node`、`go`、`python`（`python3` を試し、なければ `python`）、`rust`（`cargo`）、`docker`、`playwright`（`npx --no-install playwright --version`）。
- 配布形態の扱い（ISS-0024-CHORE#2 選択肢B）:
  - `docker` は `distribution === "docker"` の場合のみ `required: true`。
  - `--dist` 未指定時は `<targetDir>/ai-ddd.config.json` から `distribution` を読み込む（未設定時は任意扱い）。
- 返却形式: `{ ok, requireAll, distribution, tools, missingRequired, missingOptional }`。
- `requireAll: true` の場合、必須ツールチェーンが 1 つでも欠けていれば `ok: false`。

## CLI サブコマンド `ai-ddd doctor`（ISS-0024-CHORE#3 選択肢A）
- フラグ: `--target <dir>`、`--dist <docker|binary|library>`、`--require-all`、`--json`。
- 既定モードは欠落時に警告しつつ終了コード 0、`--require-all` は必須ツール欠落時に終了コード 1。

## `tests/run-all.mjs`（ISS-0024-CHORE#1 選択肢B）
- テスト実行前に `inspectToolchains` を実行する。
- 既定では欠落ツールチェーンを警告表示する。
- `--require-all` 指定時は欠落ツールチェーンがあれば終了コード 1 で終了する。
