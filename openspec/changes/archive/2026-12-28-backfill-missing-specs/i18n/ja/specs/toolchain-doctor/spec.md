<!-- ai-ddd-translation: source=../../../../specs/toolchain-doctor/spec.md sha256=9d77bd7258cb3f819a7b28651f11e5f7ff93d699ed3bb8d7f009145250b7a78d locale=ja -->

# Spec Delta

## Purpose
`ai-ddd doctor` およびテスト実行前チェックを通じて、必須言語ランタイム、配布形態に応じた Docker、および Playwright ヘッドレス Chromium を点検し、CI 前にローカル検証ツールチェーンの欠落を検出する。

## ADDED Requirements

### Requirement: Prerequisite toolchain and Playwright Chromium probing
`inspectToolchains` は `node`、`go`、`python`（`python3` の次に `python`）、`rust`（`cargo`）、`docker`、および `findPlaywrightChromium` による `playwright` を検出し、言語ランタイムと `playwright` を `required: true` として扱わなければならない（SHALL）。`findPlaywrightChromium` は環境変数上書きおよびキャッシュディレクトリから逆順ソートで Chromium を解決しなければならない（MUST）。Playwright 未検出時は `npx not found` ではなく対処可能な Chromium メッセージを表示しなければならない（MUST）。

#### Scenario: Missing required language or Playwright toolchains are listed
- **GIVEN** `node` のみが利用可能で Playwright Chromium が未インストールである
- **WHEN** `requireAll: false` で `inspectToolchains` を実行する
- **THEN** `ok` は `true`、`missingRequired` は `["go", "python", "rust", "playwright"]`、`missingOptional` に `"docker"` が含まれ、整形出力には `npx not found` ではなく `Playwright Chromium not found` が表示される

#### Scenario: Playwright Chromium resolves from environment override or cache directories
- **GIVEN** `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`、`PLAYWRIGHT_BROWSERS_PATH`（設定済みかつ `"0"` 以外）、`~/.cache/ms-playwright`、または `~/Library/Caches/ms-playwright` に Chromium バイナリが存在する
- **WHEN** `findPlaywrightChromium` を実行する
- **THEN** 上記の優先順位（キャッシュディレクトリ内は逆順ソート）で最初に一致した実行可能パスを返し、存在しなければ `null` を返す

### Requirement: Distribution-aware Docker requirement and config resolution
`inspectToolchains` は、解決された `distribution` が `"docker"` の場合にのみ `docker` を `required: true` としなければならない（MUST）。省略時、`distribution` は `ai-ddd.config.json`（`distribution` または `project.distribution`）から解決し、無ければ `openspec/config.yaml` の `Distribution:` にフォールバックしなければならない（SHALL）。有効値は `docker`、`binary`、`library` に限定され、不正な明示値・設定値はエラーで失敗しなければならない（MUST）。

#### Scenario: Docker is required only when distribution is docker
- **GIVEN** すべての言語ツールチェーンと Playwright Chromium が利用可能で Docker のみ欠落している
- **WHEN** `distribution` 未指定・`"library"`・`"binary"`・`"docker"` で `requireAll: true` の `inspectToolchains` を実行する
- **THEN** 未指定・`"library"`・`"binary"` では成功し、`"docker"` では `missingRequired: ["docker"]` で失敗する

#### Scenario: Distribution resolves from ai-ddd.config.json or falls back to openspec/config.yaml
- **GIVEN** `ai-ddd.config.json` に `distribution: "docker"` があるディレクトリ、または JSON に無く `openspec/config.yaml` に `Distribution: docker` があるディレクトリ
- **WHEN** `distribution` を省略して `inspectToolchains` を実行する
- **THEN** `distribution` は `"docker"` と解決され、Docker が必須になる

#### Scenario: Unsupported distribution value is rejected
- **GIVEN** `"dokcer"`、`"Docker"`、`"invalid"` などの不正な配布形態値が `buildProjectConfig` に渡されるか、`ai-ddd.config.json` に保存されるか、`inspectToolchains` に渡される
- **WHEN** 検証を実行する
- **THEN** 非対応または不正な配布形態エラーが送出される

### Requirement: Pre-test toolchain parity check in test runner
`tests/run-all.mjs` はテストスイート実行前に `inspectToolchains` を実行しなければならない（SHALL）。既定ではツールチェーンレポートと必須ツールチェーン欠落の警告を表示して処理を継続しなければならず（MUST）、`--require-all` 指定時に必須ツールチェーンが欠落していれば即時に終了コード 1 で失敗しなければならない（MUST）。

#### Scenario: Default test run warns on missing required toolchains
- **GIVEN** ローカル環境に必須ツールチェーンが欠落している
- **WHEN** `--require-all` なしで `tests/run-all.mjs` を実行する
- **THEN** ツールチェーンレポートと `--require-all` に言及する警告を表示してテスト実行へ進む

#### Scenario: Require-all test run fails immediately on missing required toolchains
- **GIVEN** CI またはローカル環境に必須ツールチェーンが欠落している
- **WHEN** `tests/run-all.mjs --require-all` を実行する
- **THEN** `FAIL: Missing required toolchains: ...` を出力し、テストスイート実行前に終了コード 1 で終了する
