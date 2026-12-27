<!-- ai-ddd-translation: source=../../design.md sha256=96c22f25b30c43cbcc64b3115a5e8dd02dd2f78bb3d01bd698490998f3a73e5d locale=ja -->

# 設計

## 設定（`src/config.js`、`src/installer.js`）
- `src/config.js` から `VALID_DISTRIBUTIONS = new Set(["docker", "binary", "library"])` をエクスポートする。
- `buildProjectConfig()` は任意の `distribution` を検証し、指定時に `ai-ddd.config.json` へ保存する。
- `loadProjectConfig()` は任意の `distribution`（またはレガシーな `project.distribution`）を検証し、`config.distribution`（`"docker" | "binary" | "library" | null`）を返す。
- `src/installer.js` の `initProject()` は `buildProjectConfig()` に `distribution: dist` を渡す。

## `src/doctor.js` モジュール
- 検査対象: `node`、`go`、`python`（`python3` を試し、なければ `python`）、`rust`（`cargo`）、`docker`、および `playwright`（`findPlaywrightChromium` を使用）。
- `findPlaywrightChromium({ env, homeDir, existsSync, readdirSync })`:
  - `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` を優先し、次に `PLAYWRIGHT_BROWSERS_PATH`（`"0"` 以外の場合）・`~/.cache/ms-playwright`・`~/Library/Caches/ms-playwright` 配下を逆順ソートで探索してヘッドレス Chromium バイナリを検出する。
  - `Playwright (Chromium)` を `required: true` とし、欠落時は `npx not found` ではなく `missingDetail`（`Playwright Chromium not found (set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH or run 'npx playwright install chromium')`）を表示する。
- 配布形態の扱い（ISS-0024-CHORE#2 選択肢B）:
  - `docker` は `distribution === "docker"` の場合のみ `required: true`。
  - `--dist` 未指定時は `readDistribution(targetDir)` が `<targetDir>/ai-ddd.config.json` の `distribution` / `project.distribution` を読み取り、未設定時は `<targetDir>/openspec/config.yaml` の `Distribution:` へフォールバックする（どちらもなければ `null` / 任意扱い）。
  - 明示指定・設定由来ともに `VALID_DISTRIBUTIONS` で検証し、不正値は例外を送出する。
- 返却形式: `{ ok, requireAll, distribution, tools, missingRequired, missingOptional }`。
- `requireAll: true` の場合、必須ツールチェーンが 1 つでも欠けていれば `ok: false`。

## CLI サブコマンド `ai-ddd doctor`（ISS-0024-CHORE#3 選択肢A）
- フラグ: `--target <dir>`、`--dist <docker|binary|library>`、`--require-all`、`--json`。
- 不正な `--dist` 値は `VALID_DISTS` で拒否し（設定ファイル由来の不正値も捕捉）、終了コード 1 を返す。
- 既定モードは欠落時に警告しつつ終了コード 0、`--require-all` は必須ツール欠落時に終了コード 1。

## `tests/run-all.mjs`・CI・ドキュメント（ISS-0024-CHORE#1 選択肢B）
- `tests/run-all.mjs` はテスト実行前に `inspectToolchains` を実行し、既定では警告、`--require-all` 指定時は必須ツール欠落で終了コード 1 で終了する。
- `.github/workflows/pr-check.yml` を `npm test -- --require-all` に更新し、CI で欠落時に失敗させる。
- `AGENTS.md`・`AGENTS.ja.md`・`CLAUDE.md`・`CLAUDE.ja.md`・`README.md`・`README.ja.md` に `ai-ddd doctor` と CI と同じツールチェーンでのローカル検証手順（`npm test -- --require-all`）を記載する。
