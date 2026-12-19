## RENAMED Requirements

- FROM: `### Requirement: Translated artifacts alongside English masters`
- TO: `### Requirement: Translated artifacts alongside base-language documents`

## MODIFIED Requirements

### Requirement: Project locale configuration
`ai-ddd` で初期化されたプロジェクトは、必須の基調言語（`locale.base`、有効な BCP 47 言語タグ、既定 `en`）と、任意のサポート言語リスト（`locale.supported`、0 個以上の重複しない有効な BCP 47 言語タグ、`base` を含めない）を設定ファイルに記録 SHALL する。旧形式（`master` / `user`）の設定ファイルも読み込み時に新形式へ自動変換して互換を維持 SHALL する。

#### Scenario: Locale is recorded at initialization
- **GIVEN** 空のターゲットディレクトリ
- **WHEN** `ai-ddd init --base-locale en --supported-locales ja,fr ... --yes` を実行する
- **THEN** プロジェクト設定に `locale.base: "en"` と `locale.supported: ["ja", "fr"]` が記録され、生成された `AGENTS.md` と OpenSpec 設定の context に「基調言語 `en` で文書を作成し、`ja`・`fr` の派生翻訳を併置する」旨が記載される

#### Scenario: Default locale is English only
- **GIVEN** 言語フラグを指定しない非対話初期化（`--yes`）
- **WHEN** 初期化が完了する
- **THEN** `locale.base` は `en`、`locale.supported` は `[]` として記録され、派生翻訳ファイルは要求されない

#### Scenario: Legacy locale configuration remains readable
- **GIVEN** `ai-ddd.config.json` に旧形式 `{ "master": "en", "user": "ja" }` が記録された既存プロジェクト
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 設定は内部的に `base: "en"`、`supported: ["ja"]` として扱われ、検査が継続する

#### Scenario: BCP 47 extension tags are accepted
- **GIVEN** `en-US-u-ca-gregory` や `de-DE-u-co-phonebk` のような有効な BCP 47 拡張タグ
- **WHEN** `ai-ddd init` または `ai-ddd verify` がロケールを検証する
- **THEN** `Intl.getCanonicalLocales()` により受理・正規化される

#### Scenario: Malformed new locale configuration is rejected
- **GIVEN** `ai-ddd.config.json` に不正な新形式 `locale`（例: `{ "supported": "ja" }`、非オブジェクトの `locale`、空の `{}`、または `base` と `master` の混在）が記録されている
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** 旧形式 `{ master, user }` へフォールバックせず、終了コード 1 で失敗して不正な設定を報告する

### Requirement: Translated artifacts alongside base-language documents
`locale.supported` に 1 つ以上の言語が含まれる場合、ワークフローは基調言語（`locale.base`）の基調文書を先に作成し、全サポート言語の翻訳ファイルを作成 MUST する。変更内成果物（`proposal`・`specs`・`design`・`test-plan`）は変更ディレクトリ内の `i18n/<locale>/` に同じ相対パスで、永続文書（メイン仕様・`docs/domain/`・試験仕様書）は同じディレクトリに `<basename>.<locale>.md` として置く。翻訳は ID・識別子・GIVEN/WHEN/THEN 構造を基調文書と一致させ MUST する。基調言語自身を派生先として置いてはならない（MUST NOT）。

#### Scenario: Japanese translation is created for each change artifact
- **GIVEN** `base: "en"`、`supported: ["ja"]` のプロジェクトで変更の `proposal.md` と `specs/<context>/<capability>/spec.md` が作成された
- **WHEN** 成果物作成ステップが完了する
- **THEN** 変更ディレクトリに `i18n/ja/proposal.md` と `i18n/ja/specs/<context>/<capability>/spec.md` が存在し、Requirement / Scenario の ID と英語識別子が基調文書と一致する

#### Scenario: Derived translations are created for every supported locale
- **GIVEN** `base: "en"`、`supported: ["ja", "fr"]` のプロジェクトで変更の `proposal.md` と `specs/<context>/<capability>/spec.md` が作成された
- **WHEN** 成果物作成ステップが完了する
- **THEN** 変更ディレクトリに `i18n/ja/` と `i18n/fr/` のそれぞれに `proposal.md` と `specs/<context>/<capability>/spec.md` が存在し、Requirement / Scenario の ID と英語識別子が基調文書と一致する

#### Scenario: Persistent documents keep sibling translations
- **GIVEN** `base: "en"`、`supported: ["ja"]` のプロジェクトで変更がアーカイブされメイン仕様が更新された
- **WHEN** 翻訳同期ステップが完了する
- **THEN** `openspec/specs/<context>/<capability>/spec.ja.md` と `docs/domain/ubiquitous-language.ja.md` が基調文書と同じディレクトリに存在し、最新基調文書のハッシュを記録している

#### Scenario: Non-English base language uses English as a derived sibling
- **GIVEN** `base: "ja"`、`supported: ["en"]` のプロジェクトで変更がアーカイブされメイン仕様が更新された
- **WHEN** 翻訳同期ステップが完了する
- **THEN** `openspec/specs/<context>/<capability>/spec.md` が `ja` の基調文書となり、同じディレクトリに `spec.en.md` が最新基調文書のハッシュ付きで存在する

#### Scenario: OpenSpec validation ignores translation files
- **GIVEN** 基調文書 `spec.md` と派生翻訳 `spec.ja.md` を含む変更
- **WHEN** `openspec validate --strict` を実行する
- **THEN** 基調仕様のみが検証対象となり、翻訳ファイルによる重複・形式エラーは発生しない

### Requirement: Stale translation detection
各翻訳ファイルは `ai-ddd-translation` ヘッダに翻訳元の基調文書の内容ハッシュを記録 SHALL し、`ai-ddd verify` は基調文書ハッシュと一致しない翻訳、対応する基調文書が存在しない孤立翻訳、パスとヘッダの言語不一致、および `locale.base` と同じ言語の冗長な派生翻訳を違反として報告 MUST する。`locale.supported` のいずれかの言語で必須翻訳が欠落している場合も違反とする。

#### Scenario: Master edited without updating translation
- **GIVEN** 基調文書 `design.md` 更新後に `i18n/ja/design.md` の記録ハッシュが更新されていない
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、陳腐化した翻訳ファイルと翻訳元の基調文書を報告する

#### Scenario: Required translation is missing
- **GIVEN** `base: "en"`、`supported: ["ja", "fr"]` のプロジェクトで `docs/domain/ubiquitous-language.fr.md` が存在しない
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、欠落している翻訳ファイルを報告する

#### Scenario: Redundant translation for the base locale is rejected
- **GIVEN** `base: "en"` のプロジェクトに `docs/domain/ubiquitous-language.en.md` が置かれている
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、基調言語と同一の冗長な派生翻訳を報告する

### Requirement: Localized Web UI
Presentation 層の Web UI は、すべての表示文言をロケール別メッセージカタログから取得 SHALL する。基調言語（`locale.base`）のカタログは常に必須とし、Web UI は既定で基調言語を表示 MUST する。`locale.supported` の全言語分のカタログを保持し、すべての派生カタログは基調言語カタログとキー集合が一致 MUST する。HTML の言語属性は表示中のロケールと一致 MUST し、実行時に基調言語および全サポート言語へ切替可能 SHALL とする。

#### Scenario: UI renders in the configured locale
- **GIVEN** `base: "en"`、`supported: ["ja", "fr"]` で初期化した Web UI
- **WHEN** 既定設定および各サポート言語（`ja`・`fr`）で画面を表示する
- **THEN** 既定では `<html lang="en">` と英語カタログ文言が表示され、切替時は指定したサポート言語のカタログ文言と `<html lang>` が表示される

#### Scenario: Catalog key mismatch is rejected
- **GIVEN** 基調言語カタログに存在するキーがサポート言語カタログに欠落している、またはサポート言語のカタログファイル自体が存在しない
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、欠落キーまたは不足カタログを報告する

## ADDED Requirements

### Requirement: Web UI catalogs track base catalog hashes
各 `presentation/i18n/` は `translations.lock.json` で派生カタログが追従する基調カタログの SHA-256 ハッシュを記録 SHALL する。`ai-ddd verify` は欠落・参照元不一致・ハッシュ不一致を違反として報告 MUST し、`ai-ddd i18n stamp` は同ファイルを更新 SHALL する。`locale.supported` 外の派生翻訳・カタログは警告（`[Unsupported Translation Locale]`）のみ出力 SHALL する。

#### Scenario: Base catalog change without re-stamping lock is rejected
- **GIVEN** `presentation/i18n/translations.lock.json` に記録済みの基調カタログが後から変更され、再 stamp されていない
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、`[Stale Catalog Translation]` を報告する

#### Scenario: Missing catalog hash entry is rejected
- **GIVEN** `locale.supported` にサポート言語がある（または派生カタログが存在する）状態で `translations.lock.json` または対象ロケールのエントリが存在しない
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、`[Missing Catalog Hash]` を報告する

#### Scenario: Stamping a Web UI catalog updates translations.lock.json
- **GIVEN** `presentation/i18n/` 配下に基調カタログと派生カタログが存在する
- **WHEN** `ai-ddd i18n stamp --target <dir> <catalog-file>` を実行する
- **THEN** 同じディレクトリの `translations.lock.json` に対象 `<locale>` の `source`（基調カタログファイル名）と最新 `sha256` が書き込まれ、後続の `ai-ddd verify` が成功する（文言変更が不要な場合の意図的な追従確認・エラー回避手段としても機能する）

#### Scenario: Unsupported locale translation or catalog emits warning without failing
- **GIVEN** `locale.supported` が `["ja"]` のプロジェクトに、最新のハッシュを持つ `docs/domain/ubiquitous-language.fr.md` またはキー整合かつハッシュ記録済みの `fr.ts` カタログが存在する
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で成功し、警告として `[Unsupported Translation Locale]` を出力する
