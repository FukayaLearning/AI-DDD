<!-- ai-ddd-translation: source=spec.md sha256=4718ddc53148654cf1e1f50695778939fe1f299a8848c9dabfb95005abf2e697 locale=ja -->

# cli-installer 仕様

## 目的
OpenSpec（`ddd-driven`）、戦略的 DDD 文書、クリーンな 4 層言語スケルトン、配布形態別の結合テストハーネス、および静的ガバナンス検証を備えた新規・既存 Git リポジトリを初期化する Node.js CLI（`ai-ddd`）を定義する。

## 要件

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

### Requirement: Verification evidence completeness check
CLI は、アクティブ変更の `[verify]` タスクで `README.md` または（`check.sh` と `result.txt`）もしくは `review.md` が欠落している場合に非ゼロで終了する `ai-ddd evidence --check [--change <name>] [--target <dir>] [--json]` を提供しなければならない（SHALL）。`README.md` は `Task:`、`Commit:`、`Files:`、`Result:` ラベルを含めなければならない（SHALL）。`openspec/changes/archive/` 配下の変更は無視しなければならない（SHALL）。

#### Scenario: Missing evidence fails the check
- **GIVEN** `evidence/<task-id>/README.md` のないアクティブ変更の `[verify]` タスク
- **WHEN** `ai-ddd evidence --check --change <name>` を実行する
- **THEN** 終了コード 1 で終了し、タスク ID と欠落パスを報告する

#### Scenario: Complete evidence passes the check
- **GIVEN** 対象変更の全 `[verify]` タスクが必須証跡ファイルとラベルを持つ
- **WHEN** `ai-ddd evidence --check --change <name>` を実行する
- **THEN** 終了コード 0 で終了し、検証済みタスク数を報告する

#### Scenario: Archived changes are not checked
- **GIVEN** 証跡規約導入前のアーカイブ済み変更
- **WHEN** `--change` なしで `ai-ddd evidence --check` を実行する
- **THEN** アーカイブ済み変更は無視され失敗しない

### Requirement: Distributed copy drift detection
プラットフォームの検証（`npm run verify:examples`）は、各リファレンスサンプルに配置された `ddd-driven` スキーマ・テンプレートおよび各 AI ツール向け `ddd-workflow` スキルが、ルートの原本と内容一致することを検査し、差分があれば失敗しなければならない（MUST）。

#### Scenario: Example schema diverges from the root schema
- **GIVEN** `examples/go/openspec/schemas/ddd-driven/templates/tasks.md` がルートの `schemas/ddd-driven/templates/tasks.md` と異なる
- **WHEN** `npm run verify:examples` を実行する
- **THEN** コマンドは非ゼロで終了し、差分のあるファイルと原本のパスを報告する

### Requirement: Generated configuration rules are YAML-safe strings
`ai-ddd init` は、生成する `openspec/config.yaml` の `rules` 配下の全スカラー値を YAML 安全なクォート済み文字列として出力しなければならない（SHALL）。これにより `: ` や `#` などを含むルール文がマッピングやコメントではなく文字列要素としてパースされ、`rules.tasks` が `openspec` CLI から文字列配列として読める。

#### Scenario: Rules containing a colon are parsed as strings
- **GIVEN** `rules.tasks` に `Order TDD strictly: ...` のような文を含む `ai-ddd init` 生成プロジェクト
- **WHEN** 生成プロジェクト内で `openspec new change <name>` または `openspec instructions tasks --change <name> --json` を実行する
- **THEN** "Rules for 'tasks' must be an array of strings" 警告は出ず、`rules.tasks` 配列が適用される

#### Scenario: Distributed example configurations stay YAML-safe
- **GIVEN** `examples/{typescript,python,go,rust}/openspec/config.yaml` のリファレンス実装
- **WHEN** `npm run verify:examples` を実行する
- **THEN** 各サンプルの `rules` スカラーはクォートされ、`rules.tasks` は文字列配列としてパースされ、生成器出力からの乖離があればドリフトが報告される

### Requirement: Generated project configuration carries verification evidence rules
`ai-ddd init` は、生成する `openspec/config.yaml`（`rules.tasks` と `operations.apply.guidance`）および `AGENTS.md` に `[verify]` 検証証跡規約を含めなければならない（SHALL）。

#### Scenario: Generated configuration carries evidence rules
- **GIVEN** 任意の言語・配布形態で `ai-ddd init` が完了した
- **WHEN** 生成された `openspec/config.yaml` を検査する
- **THEN** `rules.tasks` と `operations.apply.guidance` に `[verify]` タグ、`evidence/<task-id>/` レイアウト（`Task:`/`Commit:`/`Files:`/`Result:` を持つ `README.md`、および `check.sh` + `result.txt` または `review.md`）、証跡をタスクとコミットする要件、アーカイブ時の保持が記載されている

#### Scenario: Generated AGENTS.md carries evidence convention
- **GIVEN** `ai-ddd init` が完了した
- **WHEN** 生成された `AGENTS.md` を検査する
- **THEN** `[verify]` タグ、`evidence/<task-id>/` レイアウト、タスクとのコミット、`ai-ddd evidence --check` コマンドが記載されている

### Requirement: Roadmap generation and verification command
CLI は `ai-ddd roadmap --write --target <dir>` で `docs/issues/` から `docs/roadmap.md` と `docs/roadmap.ja.md` を生成しなければならない（SHALL）。`ai-ddd roadmap --check --target <dir>` は roadmap と課題ファイルの整合を検査し、違反があれば終了コード 1 で失敗しなければならない（SHALL）。`--json` 指定時は結果を JSON で標準出力に出力しなければならない（SHALL）。`docs/issues/` が存在しない場合は検査をスキップしなければならない（SHALL）。

#### Scenario: Roadmap is generated
- **GIVEN** `docs/issues/` に合意済み課題ファイルがある
- **WHEN** `ai-ddd roadmap --write --target <dir>` を実行する
- **THEN** `docs/roadmap.md` と `docs/roadmap.ja.md` が生成され、コマンドは終了コード 0 で終了する

#### Scenario: Inconsistent roadmap fails the check
- **GIVEN** `docs/issues/` に重複した課題ID がある
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、重複した ID を報告する

#### Scenario: Missing roadmap directory is skipped
- **GIVEN** `docs/issues/` を持たないプロジェクト
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査をスキップする

### Requirement: Base branch sync check for the roadmap command
`ai-ddd roadmap --check --target <dir> --base <ref>` は、現在のブランチが `<ref>` を含まない場合に終了コード 1 で失敗しなければならない（SHALL）。`--base` が指定されない場合は既存の roadmap 検査のみを実行しなければならない（SHALL）。対象が Git 管理下でない場合は base 検査をスキップしなければならない（SHALL）。

#### Scenario: Branch behind the base fails
- **GIVEN** `feat/example` ブランチが `origin/master` の最新コミットを含んでいない
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、base ブランチの取り込みが必要であることを報告する

#### Scenario: Up-to-date branch passes
- **GIVEN** `feat/example` ブランチが `origin/master` を含む
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** コマンドは roadmap 検査を実行し、違反がなければ終了コード 0 で終了する

#### Scenario: Non-Git target skips the base check
- **GIVEN** Git 管理下でないターゲットディレクトリ
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** base 検査はスキップされ、roadmap 検査の結果のみで終了する

### Requirement: Glossary reference-integrity verification command

CLI は `ai-ddd glossary --check [--target <dir>] [--json]` を提供しなければならない（SHALL）。英語版・日本語版の存在、翻訳ヘッダの有無と陳腐化、相対リンクの解決、用語ID の一致、必須用語の存在を検査し、違反があれば終了コード 1 で失敗しなければならない（MUST）。`docs/glossary.md` を持たないプロジェクトでは終了コード 0 でスキップしなければならない（SHALL）。`--json` は結果を JSON で標準出力に出力しなければならない（SHALL）。

#### Scenario: Valid glossary passes
- **GIVEN** `docs/glossary.md` と `docs/glossary.ja.md` が整合している
- **WHEN** `ai-ddd glossary --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査した用語数を報告する

#### Scenario: Project without glossary is skipped
- **GIVEN** `docs/glossary.md` を持たない生成プロジェクト
- **WHEN** `ai-ddd glossary --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、検査をスキップする

#### Scenario: JSON output reports violations
- **GIVEN** 用語ID が英語版と日本語版で一致しない
- **WHEN** `ai-ddd glossary --check --target <dir> --json` を実行する
- **THEN** 標準出力に `ok: false` と違反の配列を含む JSON が出力され、終了コードは 1 になる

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

### Requirement: Base branch initialization and Git policy configuration
`ai-ddd init` は `--base-branch <name>` を受け付け（対話時は検出された Git デフォルトブランチを使用し、Git 外では `master` へフォールバック）、`ai-ddd.config.json` に `git: { baseBranch, mergeMethod, mergeCommitSubjectFormat }` を永続化しなければならない（SHALL）。`loadProjectConfig` は `git` 省略時に後方互換デフォルトを提供しつつ、`git.baseBranch` と `git.mergeMethod`（`merge`、`squash`、`rebase`）を検証しなければならない（MUST）。

#### Scenario: Non-interactive init persists explicit base branch
- **GIVEN** `ai-ddd init --base-branch main --yes` で初期化された対象ディレクトリ
- **WHEN** `ai-ddd.config.json` が読み込まれる
- **THEN** `config.git.baseBranch` は `"main"`、`config.git.mergeMethod` は `"merge"`、件名形式には `ISS-<NNNN>-<TYPE>` と `Change: <change>` が含まれる

#### Scenario: Invalid base branch or merge method is rejected
- **GIVEN** `--base-branch "bad branch"` または `git.mergeMethod: "fast-forward"` を持つ `ai-ddd.config.json`
- **WHEN** `ai-ddd init` または `loadProjectConfig` が実行される
- **THEN** 明確なエラーメッセージでバリデーションが失敗する

#### Scenario: Existing config without git section keeps safe defaults
- **GIVEN** `git` フィールドを持たない既存の `ai-ddd.config.json`
- **WHEN** `loadProjectConfig` が解析する
- **THEN** `config.git.baseBranch` は `"master"`、`config.git.mergeMethod` は `"merge"` をデフォルトとする

### Requirement: Config-driven base branch defaults across CLI commands
`ai-ddd pr-scope` と `ai-ddd loop init` は `--base` 省略時に `config.git.baseBranch` をデフォルトとし（`pr-scope` は `origin/<baseBranch>`、`loop init` は `<baseBranch>`）、設定未存在時は `master` へフォールバックしなければならない（SHALL）。生成された `openspec/config.yaml` と `AGENTS.md` は設定済みベースブランチとマージコミット方針を記録しなければならない（MUST）。

#### Scenario: Loop init inherits configured base branch
- **GIVEN** `ai-ddd.config.json` で `git.baseBranch: "main"` を設定したリポジトリ
- **WHEN** `--base` なしで `ai-ddd loop init --run-id demo --mode HOTL --unit epic/demo` が実行される
- **THEN** `state.json` に `baseBranch: "main"` が記録される

#### Scenario: Generated AGENTS.md documents merge commit policy
- **GIVEN** `ai-ddd init --base-branch main --yes` で初期化されたプロジェクト
- **WHEN** 生成された `AGENTS.md` と `openspec/config.yaml` を検査する
- **THEN** どちらもベースブランチとして `main` を参照し、squash よりマージコミットを推奨し、`ISS-<NNNN>-<TYPE>` と `Change:` の件名規約を含む

### Requirement: Docs verification profile, link checking, and agent-doc parity
`ai-ddd verify` は `--profile <ddd|docs>` を受け付けなければならない（SHALL）。`docs` プロファイルでは翻訳、用語集、ロードマップ、証跡、`README`/`docs`/`openspec/specs`/`examples` の相対リンク/アンカー（`<file>:<line>` 報告）、および `AGENTS.md`/`CLAUDE.md` 同期を検査する。

#### Scenario: Broken relative doc link fails with file and line
- **GIVEN** `docs/` 配下 5 行目に壊れた相対リンクを含む Markdown ファイル
- **WHEN** `ai-ddd verify --profile docs --target <dir>` を実行する
- **THEN** 終了コード 1 でファイルパスと行番号 `5` を含む `[Broken Doc Link]` を報告する

#### Scenario: AGENTS.md and CLAUDE.md drift fails verification
- **GIVEN** `AGENTS.md` と `CLAUDE.md` に差分がある
- **WHEN** `ai-ddd verify --profile docs --target <dir>` を実行する
- **THEN** 終了コード 1 で `[Agent Doc Drift]` を報告する

### Requirement: Evidence check skips cleanly when no active changes exist
`--change` 省略時かつアクティブ変更が 0 件の場合、`ai-ddd evidence --check` は終了コード 0、`skipped: true`、および `SKIP:` ログを返さなければならない（MUST）。

#### Scenario: Zero active changes skips evidence check with log
- **GIVEN** アクティブ変更が存在しないリポジトリ
- **WHEN** `ai-ddd evidence --check --target <dir>` を実行する
- **THEN** 終了コード 0 で `SKIP:` 行を出力する

### Requirement: Traceability matrix freshness verification
`ddd-driven` プロジェクトに `docs/traceability/matrix.md` が存在する場合、`ai-ddd verify` は鮮度を検証し陳腐化時に `[Stale Traceability Matrix]` で失敗しなければならない（MUST）。

#### Scenario: Stale traceability matrix fails verification
- **GIVEN** 再生成結果と一致しない `docs/traceability/matrix.md`
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 終了コード 1 で `[Stale Traceability Matrix]` を報告する

### Requirement: Review feedback CLI and verifier integration
CLI は `ai-ddd review <finding|perspective|consolidate|resolve|check>`（および `ai-ddd review --check`）を公開しなければならない（SHALL）。`verifyProject` は `docs` と `ddd` の両プロファイルで `checkReviews` を呼び出し、レビュー指摘記録が存在しない場合はクリーンにスキップしなければならない（MUST）。

#### Scenario: Verifier invokes checkReviews cleanly across profiles
- **GIVEN** レビュー指摘記録が存在しない、または検証済みクローズ記録を持つリポジトリ
- **WHEN** `ai-ddd verify --profile docs` または `ai-ddd verify --target <dir>` を実行したとき
- **THEN** 検証は成功し、未クローズの指摘がある場合は失敗する

### Requirement: Evidence CLI index and reproduce flags
`ai-ddd evidence` は `openspec/changes/<name>/evidence/index.md` を出力する `--index --change <name>` と、`check.sh` を再実行して不足ツールチェーンのスキップ理由を出力する `--check --reproduce` を支援しなければならない（SHALL）。

#### Scenario: CLI generates index and runs reproduce check
- **GIVEN** 完了済み `[verify]` タスク証跡を持つアクティブ変更
- **WHEN** `ai-ddd evidence --index --change <name>` と `ai-ddd evidence --check --change <name> --reproduce` を実行したとき
- **THEN** `evidence/index.md` が生成され、結果が一致していればいずれも終了コード 0 で終了する
