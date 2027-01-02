<!-- ai-ddd-translation: source=spec.md sha256=8365040163f791fabfed97a5e69d0a78dc226aa8ff594b9a4c5e34f04e260a3e locale=ja -->

# spec-leakage 仕様

## 目的
英語基調の OpenSpec 仕様ファイルにおける実装漏洩（エラーコード、アーキテクチャ役割名、内部 CamelCase クラス名、技術・フレームワーク用語）を機械的に検出し、設定可能な許可リスト・禁止リストおよび変更仕様への増分導入を支援する。

## 要件

### Requirement: Default implementation-leakage pattern detection
`checkSpecLeakage` は 4 つのルール群（`error-code`: `ERR_*`/`E_*`、`arch-role`: `Controller` / `Repository` / `Mapper` / `Gateway` / `DTO`、`internal-class`: CamelCase 実装サフィックス、`tech-term`: SQL / HTTP / フォーマット / フレームワーク用語）で漏洩を検出しなければならない（SHALL）。同一行の同じ位置・語に対する重複一致は除外しなければならず（MUST）、各指摘は `[Spec Leakage] <rel>:<line> '<term>' (<rule>)` 形式で報告しなければならない（MUST）。清浄なドメイン語彙では指摘ゼロでなければならない（MUST）。

#### Scenario: Default rules flag leaked terms with file, line, and rule
- **GIVEN** 3 行目に `ERR_INVALID_ORDER`、`InvoiceService`、`OrderMapperImpl`、`Repository`、`HTTP`、`JSON` を含むアクティブな変更の `spec.md`
- **WHEN** `checkSpecLeakage` を実行する
- **THEN** 各語がリポジトリ相対パス、行番号 `3`、引用符付き語句、およびルール名（`error-code` / `internal-class` / `arch-role` / `tech-term` 群、`SELECT`/`INSERT`/`UPDATE`/`DELETE`/`HTTP`/`HTTPS`/`JSON`/`YAML`/`SQL`/`Playwright`/`React`/`Vue`/`Angular`/`Express`/`FastAPI`/`PostgreSQL`/`MySQL`/`Redis`/`Docker` および `Service`/`Impl`/`Handler`/`Manager`/`Factory`/`Adapter`/`Client`/`DAO`/`DTO`/`Entity`/`Model`/`Request`/`Response`/`Exception`/`Error`/`Validator`/`Processor`/`Provider`/`Resolver`/`Serializer`/`Deserializer`/`Store`/`Cache`/`Queue`/`Worker` サフィックスを含む）付きで報告される

#### Scenario: Overlapping default rules do not duplicate findings
- **GIVEN** 複数の既定ルールに同一位置で一致する語（`arch-role` と `internal-class` の両方に一致する `DTO` など）を含む行
- **WHEN** `checkSpecLeakage` を実行する
- **THEN** 行内の各 `(index, term)` 出現につき 1 回のみ報告される

#### Scenario: Clean domain vocabulary produces no findings
- **GIVEN** `Order`、`Payment`、`Customer` などのドメイン語彙のみで観測可能な振る舞いを記述したアクティブな変更の `spec.md`
- **WHEN** `checkSpecLeakage` を実行する
- **THEN** 指摘は 0 件となる

### Requirement: English-base-only target filtering and incremental scoping
`findSpecFiles` は `openspec/specs/` およびアクティブな `openspec/changes/<change>/specs/`（直下の `specs/spec.md` を含む）配下の英語基調 `spec.md` のみを走査しなければならず（MUST）、`archive/`、`i18n/`、`design.md`、および `spec.ja.md` などのロケール派生ファイルを無視しなければならない（MUST）。`changedFiles` または `base` が指定された場合は一致する変更ファイルのみに限定しなければならない（MUST）。`changedFiles`、`base`、`scanAll: true` のいずれも無い場合は、アクティブな変更の delta spec のみを既定対象としなければならない（MUST）。

#### Scenario: Translations, design documents, and archived specs are ignored
- **GIVEN** `openspec/specs/orders/spec.ja.md`、`openspec/changes/foo/design.md`、および `openspec/changes/archive/2026-12-01-old/specs/orders/spec.md` に漏洩語がある
- **WHEN** `scanAll: true` で `findSpecFiles` と `checkSpecLeakage` を実行する
- **THEN** 対象ファイルは 0 件となり、指摘も 0 件となる

#### Scenario: Default mode scans only active change delta specs
- **GIVEN** 既存の `openspec/specs/legacy/spec.md` に漏洩語があり、`openspec/changes/active/specs/orders/spec.md` は清浄である
- **WHEN** `changedFiles`、`base`、`scanAll: true` なしで `checkSpecLeakage` を実行する
- **THEN** `openspec/specs/legacy/spec.md` はスキップされ、指摘は 0 件となる

#### Scenario: Explicit changed-file or base-ref scoping scans only matching changed specs
- **GIVEN** `openspec/specs/touched/spec.md` に `InvoiceService`、`openspec/specs/legacy/spec.md` に `HTTP` が含まれる
- **WHEN** `changedFiles: ["openspec/specs/touched/spec.md", "openspec/specs/legacy/spec.ja.md"]`（または `<base>...HEAD` と作業ツリー変更・未追跡ファイルを取る同等の `--base <ref>`）で `checkSpecLeakage` を実行する
- **THEN** `openspec/specs/touched/spec.md` のみが走査・報告される

#### Scenario: Directly placed change spec file is matched
- **GIVEN** アクティブな変更が `HTTP` を含む `openspec/changes/active/specs/spec.md` を定義している
- **WHEN** `changedFiles: ["openspec/changes/active/specs/spec.md"]` で `checkSpecLeakage` を実行する
- **THEN** そのファイルが対象となり `HTTP` が報告される

### Requirement: Configurable specLeakage settings and verifier integration
`loadProjectConfig` は `specLeakage`（`enabled`、`allowlist`、`denylist`）を検証し、既定値 `{ enabled: true, allowlist: [], denylist: [] }` を適用しなければならない（SHALL）。`checkSpecLeakage` は `enabled: false` のとき空配列を返し、`allowlist` の完全一致を除外し、`denylist` の語境界一致を `(denylist)` で報告しなければならない（MUST）。`verifyProject` は `ddd-driven` プロジェクトで実行し（schema v2 以上ではエラー、v1 では警告）、`verification.profile` が `"docs"` の場合はスキップしなければならない（MUST）。

#### Scenario: Allowlist, denylist, and disable toggle control leakage findings
- **GIVEN** `JSON` と `AcmeInternal` を含むアクティブな変更の `spec.md`
- **WHEN** `{ enabled: false }` または `{ allowlist: ["JSON"], denylist: ["AcmeInternal"] }` で `checkSpecLeakage` を実行する
- **THEN** `{ enabled: false }` は指摘 0 件となり、allowlist/denylist 設定では `JSON` を除外して `AcmeInternal` を `(denylist)` で報告する

#### Scenario: Malformed specLeakage configuration is rejected
- **GIVEN** `ai-ddd.config.json` が `specLeakage` に配列、`{ enabled: "false" }`、`{ allowlist: "JSON" }`、または `{ denylist: [123] }` を指定している
- **WHEN** `loadProjectConfig` で解析する
- **THEN** `config: null` と `specLeakage` に言及するエラーを返す

#### Scenario: Docs-only verification profile skips spec leakage checks
- **GIVEN** `ai-ddd.config.json` に `verification.profile: "docs"` を設定したリポジトリ
- **WHEN** `ai-ddd verify --target .` を実行する
- **THEN** `verifyProject` は文書・用語集・ロードマップ検査の後に戻り、`checkSpecLeakage` を実行しない

### Requirement: Environment-variable access leakage detection
`src/leakage.js` の `DEFAULT_LEAKAGE_RULES` は英語ベース `spec.md` ファイル内の生の環境変数アクセス式（`process.env.<KEY>`、`os.environ`、`os.getenv`、`os.Getenv`、`env::var`）に一致する `env-access` ルールを含み、`[Spec Leakage] <rel>:<line> '<term>' (env-access)` として報告しなければならない（SHALL）。

#### Scenario: Raw env access expressions in spec.md are flagged
- **GIVEN** `process.env.RETRY_LIMIT`、`os.getenv`、`os.Getenv`、または `env::var` を参照するアクティブな変更の `spec.md`
- **WHEN** `checkSpecLeakage` を実行したとき
- **THEN** 各出現がルール `(env-access)` 付きで報告される
