## MODIFIED Requirements

### Requirement: Language, structure, and traceability conventions in templates
`ddd-driven` のテンプレートと `ddd-workflow` スキルは、基調言語（`locale.base`）文書＋サポート言語（`locale.supported`）派生翻訳の作成規約、4 層の戦術的パターン別×集約サブフォルダ細分化規約（`domain/{entities,value_objects,services,repositories,shared}`、`application/{services,ports,dtos}`、`infrastructure/{repositories,gateways,mappers,drivers}`、`presentation/{controllers,views,i18n}`）、および `REQ`/`SCN`/`UT`/`IT` の ID 記法を明示 SHALL する。さらに、`OrderLine` のような集約内部要素を Entity と Value Object のどちらとしてモデル化するかを UL とコードで一致させ、仕様には内部クラス名・エラーコード・フレームワーク名・SQL/HTTP 詳細を記載しない規約を明示 MUST する。

#### Scenario: Templates show identifier notation
- **GIVEN** `ddd-driven` スキーマで生成した `spec.md`、`design.md`、および `test-plan.md` のテンプレート
- **WHEN** テンプレートを参照する
- **THEN** `### Requirement: REQ-<CTX>-<NNN> ...`、`#### Scenario: SCN-<CTX>-<NNN>-<NN> ...`、`UT-<CTX>-<NNN>`、`IT-<CTX>-<NNN>` の記法例と、戦術的パターン別フォルダ構成規約が含まれる

#### Scenario: Specification template forbids implementation leakage
- **GIVEN** `ddd-driven` の `spec.md` テンプレートと instruction
- **WHEN** capability の仕様を作成する
- **THEN** ドメイン語彙で観測可能な振る舞いを記述し、内部クラス名・エラーコード・フレームワーク名・SQL/HTTP 詳細を記載しないよう指示される

#### Scenario: Templates and skill document base and supported locale rules
- **GIVEN** `ddd-driven` のテンプレート、`schema.yaml`、および `skills/ddd-workflow/SKILL.md`
- **WHEN** ローカライズ規約を参照する
- **THEN** `locale.base`（基調言語）の文書を先に作成し、`locale.supported` の各言語について `i18n/<locale>/` および `<basename>.<locale>.md` の派生翻訳と `presentation/i18n/` カタログ（既定表示は `locale.base`）、および Web UI カタログ向けの `presentation/i18n/translations.lock.json` と `ai-ddd i18n stamp` によるハッシュ更新規約が記載される
