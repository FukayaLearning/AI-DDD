<!-- ai-ddd-translation: source=../../../../specs/cli-installer/spec.md sha256=d8fc05daa1b88caa2f3e3fe57de74229a21b5b153939d1b2b47b9d683dfa9b42 locale=ja -->

# Spec Delta

## MODIFIED Requirements

### Requirement: Interactive and non-interactive project initialization
CLI は、`typescript` / `python` / `go` / `rust`、配布形態 `docker` / `binary` / `library`、必須の基調ロケール（既定 `en`）、および 0 個以上の任意のサポートロケールに対応し、対話プロンプトと非対話フラグ（`--target`, `--name`, `--context`, `--context-code`, `--lang`, `--dist`, `--base-locale`, `--supported-locales`, レガシー `--locale`, `--tools`, `--global-schema`, `--yes`）を持つ `ai-ddd init` コマンドを提供しなければならない（SHALL）。`ai-ddd init` は検証済みの `distribution` 値（`docker`、`binary`、または `library`）を `ai-ddd.config.json` に永続化しなければならない（SHALL）。

#### Scenario: Non-interactive initialization creates runnable clean skeleton
- **GIVEN** 空または既存のターゲットディレクトリ
- **WHEN** `ai-ddd init --target <dir> --name <name> --context <ctx> --lang typescript --dist docker --yes` を実行する
- **THEN** `<dir>` に `openspec/schemas/ddd-driven/`、`openspec/config.yaml`（`schema: ddd-driven`）、AI ツール設定、`docs/domain/`、`docs/testing/` テスト仕様スケルトン、`Result<T, E>` とテストケース ID を持つモジュール分割 4 層スケルトン、単体/C1 カバレッジ設定、Mock+Playwright テストハーネス、Docker 結合テスト足場、および `locale: { base: "en", supported: [] }` の `ai-ddd.config.json` が配置され、`ai-ddd verify` が成功する

#### Scenario: Global schema deployment option
- **GIVEN** `ai-ddd init` に `--global-schema` を指定した
- **WHEN** 初期化を実行する
- **THEN** `ddd-driven` スキーマは `${XDG_DATA_HOME:-~/.local/share}/openspec/schemas/ddd-driven` にもインストールされる

#### Scenario: Non-English locale initialization
- **GIVEN** `ai-ddd init` に `--locale ja` を指定した
- **WHEN** 初期化を実行する
- **THEN** `--base-locale en --supported-locales ja` として扱われ、`locale: { base: "en", supported: ["ja"] }` を記録し、刻印済み `docs/domain/*.ja.md` と `en`/`ja` メッセージカタログを生成し、Web UI は既定で基調ロケール `en` を描画し `APP_LOCALE=ja` で `ja` へ切り替わる

#### Scenario: Multi-supported locales initialization
- **GIVEN** `--base-locale en --supported-locales ja,fr` を指定した
- **WHEN** 初期化を実行する
- **THEN** `ai-ddd.config.json` に `locale: { base: "en", supported: ["ja", "fr"] }` が記録され、永続文書向けの刻印済み `*.ja.md` と `*.fr.md`、`presentation/i18n/` の `en`/`ja`/`fr` カタログが生成され、Web UI は既定で `en` を描画しつつ `ja`/`fr` へ切替可能となる

#### Scenario: Non-English base locale initialization
- **GIVEN** `--base-locale ja --supported-locales en` を指定した
- **WHEN** 初期化を実行する
- **THEN** `ai-ddd.config.json` に `locale: { base: "ja", supported: ["en"] }` が記録され、基調 `.md` 文書は `ja` で生成され、刻印済み `*.en.md` 派生翻訳が生成され、Web UI は既定で `ja` を描画しつつ `en` へ切替可能となる

#### Scenario: Conflicting locale flags are rejected without writing files
- **GIVEN** `--locale ja` が `--base-locale` または `--supported-locales` と併用された
- **WHEN** `ai-ddd init` を実行する
- **THEN** ファイルを一切書き込まず終了コード 1 で終了し、競合するフラグを報告する

#### Scenario: Invalid locale code is rejected
- **GIVEN** `--base-locale`、`--supported-locales`、`--locale` に不正な BCP 47 タグ（`--base-locale ""` のような明示的空値を含む）が含まれるか、`--supported-locales` が基調ロケールを含む
- **WHEN** `ai-ddd init` を実行する
- **THEN** ファイルを一切書き込まず終了コード 1 で終了し、不正または衝突したロケールを報告する

#### Scenario: Interactive initialization prompts for base and supported locales
- **GIVEN** 言語フラグなしで `ai-ddd init` を実行する対話 TTY セッション
- **WHEN** 初期化がプロジェクトオプションを入力要求する
- **THEN** 必須の基調ロケール（既定 `en`）と任意のカンマ区切りサポートロケール（既定空）を入力要求し、不正な BCP 47 タグ・不正 CSV・基調ロケール衝突があれば即時にエラーを表示して再入力を求める（`none` または空入力はサポートロケールなし）

#### Scenario: Distribution mode is persisted in project configuration
- **GIVEN** `ai-ddd init` に `--dist docker`、`--dist binary`、または `--dist library` が指定された
- **WHEN** 初期化が完了する
- **THEN** `ai-ddd.config.json` にその `distribution` 値が記録され、`loadProjectConfig` が `docker`、`binary`、または `library` に対して検証する

### Requirement: Static architecture and coverage governance verification
CLI は、レイヤー依存違反、インラインカバレッジ除外コメント、`infrastructure/drivers/` 内の条件分岐、DDD モデル整合違反、または（`specLeakage.enabled !== false` の `ddd-driven` プロジェクトにおける）仕様の実装漏洩指摘を検出した場合に非ゼロで終了する `ai-ddd verify --target <dir>` コマンド（任意の `--base <ref>` を受付）を提供しなければならない（SHALL）。モデル整合検査は、集約・値オブジェクトのフィールドカプセル化、ドメインイベント送出または record-only 明示の存在、およびユビキタス言語用語とドメイン識別子の整合をカバーしなければならない（SHALL）。

#### Scenario: Layer boundary violation is rejected
- **GIVEN** `domain` が `application`/`infrastructure`/`presentation` をインポートしている（または `application` が `infrastructure`/`presentation`、`presentation` が `infrastructure` をインポートしている）
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し、違反ファイルと依存先を報告する

#### Scenario: Inline coverage suppression and driver branching are rejected
- **GIVEN** ソース内のインラインカバレッジ抑止ディレクティブ（`v8 ignore`, `istanbul ignore`, `pragma: no cover`, `#[coverage(off)]`）または `infrastructure/drivers/` 内の `if`/`switch`/`match`/三項演算子分岐
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し、違反したルールを特定する

#### Scenario: Aggregate or value-object encapsulation violation is reported
- **GIVEN** Go または Rust で可変状態を公開フィールドとして露出している集約または値オブジェクト
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し、集約・ファクトリ境界を回避する型とフィールドを報告する

#### Scenario: Domain events without a dispatch or record-only declaration are reported
- **GIVEN** イベントを記録するが送出/outbox 経路も record-only の明示宣言もない集約
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し、集約と欠落したイベントライフサイクルを報告する

#### Scenario: Ubiquitous-language term mismatch is reported
- **GIVEN** `docs/domain/ubiquitous-language.md` で宣言されているがソースツリー内のドメイン識別子として現れない用語
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し、不一致の用語を報告する

#### Scenario: Implementation leakage in a changed spec fails verification
- **GIVEN** schema version 2 以上の `ddd-driven` プロジェクトで、`ERR_ORDER_INVALID`、`Repository`、または `PostgreSQL` を含むアクティブな変更の delta spec がある
- **WHEN** `ai-ddd verify --target <dir>`（または `ai-ddd verify --target <dir> --base <ref>`）を実行する
- **THEN** 終了コード 1 で失敗し、`[Spec Leakage] <path>:<line> '<term>' (<rule>)` を報告する

## ADDED Requirements

### Requirement: Local verification toolchain inspection command
CLI は `node`、`go`、`python`、`rust`（`cargo`）、`docker`、および `playwright` ヘッドレス Chromium を検査する `ai-ddd doctor [--target <dir>] [--dist <docker|binary|library>] [--require-all] [--json]` を提供しなければならない（SHALL）。不正な `--dist` 値や不正な設定 `distribution` 値は終了コード 1 で拒否し、既定では警告を出して終了コード 0、`--require-all` 指定時は必須ツールチェーン欠落で終了コード 1 となり、`--json` 指定時は構造化 JSON レポートを出力しなければならない（MUST）。

#### Scenario: Default doctor mode reports toolchains and exits zero
- **GIVEN** 1 つ以上の必須ツールチェーンが欠落している可能性のあるマシン上のターゲットリポジトリ
- **WHEN** `--require-all` なしで `ai-ddd doctor --target <dir>` を実行する
- **THEN** 各検証対象ツールチェーンの状態（`OK`、`MISSING`、または `WARN`）を表示し、終了コード 0 で終了する

#### Scenario: Require-all mode fails when a required toolchain is missing
- **GIVEN** 少なくとも 1 つの必須ツールチェーン（`go`、Playwright Chromium、または `distribution` が `docker` の場合の `docker`）が欠落している
- **WHEN** `ai-ddd doctor --target <dir> --require-all` を実行する
- **THEN** 終了コード 1 で終了し、欠落した必須ツールチェーンを報告する

#### Scenario: Invalid distribution flag is rejected
- **GIVEN** `ai-ddd doctor` に `--dist invalid` または `--dist Docker` が渡された
- **WHEN** コマンドを実行する
- **THEN** 非対応の配布形態エラーを表示し、終了コード 1 で終了する

#### Scenario: JSON output emits structured toolchain report
- **GIVEN** `ai-ddd doctor --target <dir> --json` を実行した
- **WHEN** 検出処理が完了する
- **THEN** 標準出力に `ok`、`requireAll`、`distribution`、`tools`、`missingRequired`、`missingOptional` を含む JSON が出力される
