<!-- ai-ddd-translation: source=spec.md sha256=0c8fd92e702aae67cb61a24a329cc8f46d5fb171591cb1dfc498f96eff6671ec locale=ja -->

# localization Specification

## Purpose
英語をマスター言語とした上で、ユーザー指定言語の翻訳成果物（仕様書・設計書・試験仕様書・ドメイン文書）と Web UI 表示言語を管理し、翻訳の陳腐化を検出できるようにする。

## Requirements

### Requirement: Project locale configuration
`ai-ddd` で初期化されたプロジェクトは、必須の基調言語（`locale.base`、有効な BCP 47 言語タグ、既定 `en`）と、任意のサポート言語リスト（`locale.supported`、0 個以上の重複しない有効な BCP 47 言語タグ、`base` を含めない）を設定ファイルに記録しなければならない（SHALL）。旧形式（`master` / `user`）の設定ファイルも読み込み時に新形式へ自動変換して互換を維持しなければならない（SHALL）。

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
`locale.supported` に 1 つ以上の言語が含まれる場合、ワークフローは基調言語（`locale.base`）の基調文書を先に作成し、全サポート言語の翻訳ファイルを作成しなければならない（MUST）。変更内成果物（`proposal`・`specs`・`design`・`test-plan`）は変更ディレクトリ内の `i18n/<locale>/` に同じ相対パスで、永続文書（メイン仕様・`docs/domain/`・試験仕様書）は同じディレクトリに `<basename>.<locale>.md` として置く。翻訳は ID・識別子・GIVEN/WHEN/THEN 構造を基調文書と一致させなければならない（MUST）。基調言語自身を派生先として置いてはならない（MUST NOT）。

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
各翻訳ファイルは `ai-ddd-translation` ヘッダに翻訳元の基調文書の内容ハッシュを記録しなければならず（SHALL）、`ai-ddd verify` は基調文書ハッシュと一致しない翻訳、対応する基調文書が存在しない孤立翻訳、パスとヘッダの言語不一致、および `locale.base` と同じ言語の冗長な派生翻訳を違反として報告しなければならない（MUST）。`locale.supported` のいずれかの言語で必須翻訳が欠落している場合も違反とする。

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
Presentation 層の Web UI は、すべての表示文言をロケール別メッセージカタログから取得しなければならない（SHALL）。基調言語（`locale.base`）のカタログは常に必須とし、Web UI は既定で基調言語を表示しなければならない（MUST）。`locale.supported` の全言語分のカタログを保持し、すべての派生カタログは基調言語カタログとキー集合が一致しなければならない（MUST）。HTML の言語属性は表示中のロケールと一致しなければならず（MUST）、実行時に基調言語および全サポート言語へ切替可能としなければならない（SHALL）。

#### Scenario: UI renders in the configured locale
- **GIVEN** `base: "en"`、`supported: ["ja", "fr"]` で初期化した Web UI
- **WHEN** 既定設定および各サポート言語（`ja`・`fr`）で画面を表示する
- **THEN** 既定では `<html lang="en">` と英語カタログ文言が表示され、切替時は指定したサポート言語のカタログ文言と `<html lang>` が表示される

#### Scenario: Catalog key mismatch is rejected
- **GIVEN** 基調言語カタログに存在するキーがサポート言語カタログに欠落している、またはサポート言語のカタログファイル自体が存在しない
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、欠落キーまたは不足カタログを報告する

### Requirement: Web UI catalogs track base catalog hashes
各 `presentation/i18n/` は `translations.lock.json` で派生カタログが追従する基調カタログの SHA-256 ハッシュを記録しなければならない（SHALL）。`ai-ddd verify` は欠落・参照元不一致・ハッシュ不一致を違反として報告しなければならず（MUST）、`ai-ddd i18n stamp` は同ファイルを更新しなければならない（SHALL）。`locale.supported` 外の派生翻訳・カタログは警告（`[Unsupported Translation Locale]`）のみ出力しなければならない（SHALL）。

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

### Requirement: Docs-only verification profile for non-4-layer repositories
`ai-ddd.config.json` は `verification.profile: "docs"` およびリポジトリ相対のファイル/ディレクトリ配列である任意の `verification.docs` を指定してよい（MAY）。`verification.profile` が `"docs"` の場合、`ai-ddd verify --target <dir>` は 4 層 DDD ソース、分岐なしドライバ、カバレッジ除外、モデル整合、トレーサビリティ、テスト仕様の各検査をスキップしなければならず（MUST）、代わりに `ai-ddd.config.json`、`locale.supported` の全言語に対する `locale.base` 基準の文書翻訳の網羅性と鮮度、プラットフォーム用語集（`docs/glossary.md` が存在する場合）、および課題ロードマップ（`docs/issues/` が存在する場合）を検証しなければならない（MUST）。

#### Scenario: Docs-only profile passes on a root repository without 4-layer src
- **GIVEN** `ai-ddd.config.json` で `locale: { base: "en", supported: ["ja"] }` および `README.md`、`AGENTS.md`、`CLAUDE.md`、`docs/concept.md`、`docs/glossary.md`、`docs/issue-rules.md`、`docs/issues`、`openspec/specs` を対象とする `verification.profile: "docs"` を設定したリポジトリ
- **WHEN** 設定済みの全基調文書に最新かつ正しく刻印された `.ja.md` 派生があり、用語集とロードマップ検査が成功する
- **THEN** `ai-ddd verify --target .` は 4 層の `src/` ディレクトリを要求せずに終了コード 0 で終了する

#### Scenario: Docs-only profile catches stale root sibling translation
- **GIVEN** `verification.profile: "docs"` を使用し、`README.ja.md` 刻印後に `README.md` が変更されたリポジトリ
- **WHEN** `ai-ddd verify --target .` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、`[Stale Translation] README.ja.md` を報告する

#### Scenario: Generated roadmap files are excluded from translation header checks
- **GIVEN** 生成物の `docs/roadmap.md` と `docs/roadmap.ja.md` を含む `verification.profile: "docs"` のリポジトリ
- **WHEN** `ai-ddd verify --target .` を実行する
- **THEN** `docs/roadmap.ja.md` は `ai-ddd-translation` ヘッダ欠落として報告されない（鮮度は `roadmap --check` が検査する）

### Requirement: Root repository docs follow English base with Japanese siblings
AI-DDD ルートリポジトリは `locale: { base: "en", supported: ["ja"] }` を設定しなければならず（MUST）、`README.md`、`AGENTS.md`、`CLAUDE.md`、`docs/concept.md`、`docs/glossary.md`、`docs/issue-rules.md`、`docs/issues/ISS-*.md`、および全 `openspec/specs/*/spec.md` について英語基調文書（`<name>.md`）と刻印済み日本語派生（`<name>.ja.md`）を維持しなければならない（MUST）。

#### Scenario: All root specs have stamped Japanese siblings
- **GIVEN** `openspec/specs/*/spec.md` の 11 個のメイン仕様
- **WHEN** `ai-ddd verify --target .` を実行する
- **THEN** すべての `spec.md` が英語で書かれ、すべての `spec.ja.md` が `locale=ja` の有効かつ最新の `ai-ddd-translation` ヘッダを持つ
