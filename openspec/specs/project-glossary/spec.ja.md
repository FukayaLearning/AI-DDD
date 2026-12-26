<!-- ai-ddd-translation: source=spec.md sha256=7b479335bb8175687a50d407c6b4e70f33ae659e33c8e51403aa5793290108fb locale=ja -->

# project-glossary 仕様

## 目的

プラットフォーム固有用語と Bounded Context のドメイン用語を 2 層に分けて管理し、用語の所在と定義を一箇所で確認できるようにする。

## 要件

### Requirement: Two-layer vocabulary boundary

プラットフォームは語彙を 2 層で管理しなければならない（SHALL）。第 1 層は `docs/glossary.md` のメタ用語、第 2 層は各 Bounded Context の `docs/domain/ubiquitous-language.md` のドメイン用語とする。用語集はドメイン固有名詞を定義してはならず（MUST NOT）、UL を BC ドメイン用語の唯一の正とする。

#### Scenario: Meta term is resolved in the glossary
- **GIVEN** USDM や 要求／課題／要件・仕様／設計 などのメタ用語
- **WHEN** 利用者が `docs/glossary.md` を参照する
- **THEN** 各用語の定義と、必要に応じて関連文書へのリンクが得られ、BC のドメイン文書を開かずに確認できる

#### Scenario: Domain term stays in the ubiquitous language
- **GIVEN** `Order` や `Money` のような BC のドメイン固有名詞
- **WHEN** 利用者が用語の定義を探す
- **THEN** `docs/glossary.md` はその用語を定義せず、UL を唯一の定義元として参照する

### Requirement: Glossary content coverage

`docs/glossary.md` は少なくとも `USDM`・`Request`（要求）・`Issue`（課題）・`Requirement Specification`（要件・仕様）・`Design`（設計）を収録しなければならない（MUST）。さらにプラットフォームのメタ用語、DDD の戦略用語、DDD の戦術用語、ツール・エージェント名を節分けして収録しなければならない（SHALL）。

#### Scenario: Required meta terms are present
- **GIVEN** `docs/glossary.md`
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** `USDM`・`Request`・`Issue`・`Requirement Specification`・`Design` の用語ID がすべて検出され、検査が成功する

#### Scenario: Required term is missing
- **GIVEN** `docs/glossary.md` から `USDM` の行を削除した
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、欠落した用語ID を報告する

### Requirement: Machine-readable term identifiers

用語集の各用語は Markdown の表の行として表現しなければならず（SHALL）、表のヘッダ第 1 列を `Term ID` とする。各行の第 1 列は英語の安定した用語ID としなければならず（MUST）、`docs/glossary.ja.md` も同じ用語ID を用いなければならない（MUST）。

#### Scenario: English and Japanese glossaries share term IDs
- **GIVEN** `docs/glossary.md` と `docs/glossary.ja.md`
- **WHEN** 両ファイルの `Term ID` 列を比較する
- **THEN** 用語ID の集合が一致する

#### Scenario: Term ID exists only in one language
- **GIVEN** `docs/glossary.ja.md` にのみ存在する用語ID
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、英語版に存在しない用語ID を報告する

### Requirement: English base and Japanese sibling glossary

`docs/glossary.md` を英語基調とし、`docs/glossary.ja.md` を日本語版として併置しなければならない（MUST）。日本語版の先頭行は `ai-ddd-translation` ヘッダを持たなければならず（MUST）、`source` に英語基調パス、`sha256` に基調文書の内容ハッシュ、`locale=ja` を記録しなければならない（SHALL）。

#### Scenario: Japanese glossary is missing
- **GIVEN** `docs/glossary.md` は存在するが `docs/glossary.ja.md` が存在しない
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、欠落した日本語版を報告する

#### Scenario: Japanese glossary is stale
- **GIVEN** `docs/glossary.md` を編集した後に `docs/glossary.ja.md` のハッシュを更新していない
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、陳腐化した日本語版を報告する

#### Scenario: Glossary sibling carries fresh translation header
- **GIVEN** `docs/glossary.md` が更新された
- **WHEN** `docs/glossary.ja.md` を更新して `ai-ddd i18n stamp docs/glossary.ja.md` で刻印する
- **THEN** `ai-ddd glossary --check --target .` は終了コード 0 で成功する

### Requirement: Reference integrity verification

`ai-ddd glossary --check` は、英語版と日本語版の Markdown 相対リンクが既存ファイルと見出しアンカーに解決すること、用語ID の集合が一致すること、必須用語が存在すること、翻訳ヘッダが最新であることを検査しなければならない（MUST）。意味の妥当性と UL との重複判定は人間レビューに委ねなければならない（SHALL）。

#### Scenario: Broken relative link is reported
- **GIVEN** `docs/glossary.md` が存在しない `docs/missing.md` を参照している
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、壊れたリンクと参照先を報告する

#### Scenario: External URL is not fetched
- **GIVEN** `docs/glossary.md` が `https://example.com/spec` のような外部 URL を参照している
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは外部 URL を取得せず、リンク検査の対象外として成功する

#### Scenario: Semantic validity is not machine-checked
- **GIVEN** 用語の定義が実態と乖離しているが、リンク・用語ID・必須用語・翻訳ヘッダが整合している
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは成功し、意味の妥当性は人間レビューの対象として残る

### Requirement: Reject deprecated master-locale wording in active docs

`ai-ddd glossary --check` は、用語を `English base` / `英語基調` に統一するため、アクティブなプラットフォーム文書（`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, `openspec/specs/**`）内の旧表記（`英語マスター` および `English master`）を検出しなければならない（MUST）。

#### Scenario: Deprecated wording in an active spec fails verification
- **GIVEN** `openspec/specs/` 配下のアクティブ文書がインラインコード外に旧表記を含む
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、ファイルと該当フレーズを報告する

#### Scenario: Active docs free of deprecated wording pass verification
- **GIVEN** `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.md`, `docs/glossary.ja.md`, `docs/issue-rules.md`, `openspec/specs/**` が `English base` / `英語基調` を使用している
- **WHEN** `ai-ddd glossary --check --target .` を実行する
- **THEN** 検査は終了コード 0 で成功する
