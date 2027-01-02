<!-- ai-ddd-translation: source=spec.md sha256=cf2847cf3a90ea74f38a89b764bc152b539d880001497c9516368ae3f0bd11cb locale=ja -->

# ddd-schema 仕様

## 目的
1 リポジトリ 1 Bounded Context 開発向けの `ddd-driven` OpenSpec カスタムスキーマ、テンプレート、戦略的 DDD 文書レイアウト、およびマルチエージェント役割分離ルールを定義する。

## 要件

### Requirement: Strategic DDD knowledge management
`ddd-driven` スキーマは、1 リポジトリあたり 1 Bounded Context の仕様を `openspec/specs/<bounded-context>/<capability>/spec.md` 配下に整理し、`docs/domain/ubiquitous-language.md` および `docs/domain/context-map.md` との同期を要求しなければならない（SHALL）。また、各リポジトリでコアドメインの特定、汎用/支援サブドメインの区別、蒸留判断の記録を要求し、共有カーネルをコンテキスト内ユーティリティフォルダではなく Bounded Context 間のモデル部分集合として定義しなければならない（SHALL）。さらに「1 リポジトリ = 1 Bounded Context」は DDD 一般の規則ではなくプラットフォーム規約であることを明記しなければならない（SHALL）。

#### Scenario: Cross-repository integration remains explicitly deferred
- **GIVEN** `ddd-driven` で初期化されたプロジェクト
- **WHEN** `docs/domain/context-map.md` を検査する
- **THEN** 外部リポジトリ連携プロトコルは `T.B.D.` と記録され、内部コンテキスト境界とポートが文書化されている

#### Scenario: Core Domain and distillation are recorded
- **GIVEN** ドメイン文書を持つ `ddd-driven` プロジェクト
- **WHEN** proposal と design アーティファクトを作成する
- **THEN** コアドメインを特定し、該当する場合は外部コンテキストを汎用または支援サブドメインに分類し、`docs/domain/context-map.md` に蒸留の根拠を記録する

#### Scenario: Shared Kernel is defined as a cross-context agreement
- **GIVEN** `ddd-driven` スキーマ、設計テンプレート、および `ddd-workflow` スキル
- **WHEN** `domain/shared/` の説明を確認する
- **THEN** コンテキスト内の共有コードとして説明され、共有カーネルは Bounded Context 間で合意されたモデル部分集合として定義される

### Requirement: Mandatory C1 governance and multi-agent 3-role workflow
`ddd-driven` スキーマは、単体テスト除外対象（`infrastructure/drivers/` と `main` のみ）の明示、除外外での C1 分岐カバレッジ 100%、`Result<T, E>` エラーモデリング、および 3 役割マルチエージェントワークフロー（一貫した設計・実装を担うメインエージェント、ビルド/テスト/カバレッジを担う軽量実行サブエージェント、文脈ゼロの独立レビューを担う高能力サブエージェント）を強制しなければならない（SHALL）。

#### Scenario: Design template documents test exclusions and tactical artifacts
- **GIVEN** `ddd-driven` で作成された変更
- **WHEN** スキーマテンプレートから `design.md`、`test-plan.md`、`tasks.md` を生成する
- **THEN** `design.md` に Domain Model、モジュール分割 4 層アーキテクチャ、インフラ 3 分割、Unit-Test Exclusions の節が含まれ、`test-plan.md` に試験範囲・試験レベル・環境・開始/終了条件・異常系チェックリスト・試験ケース差分が含まれ、`tasks.md` は試験仕様作成→Domain TDD→Infra 異常系 TDD→Application Scenario TDD→Presentation Mock+Browser TDD→結合テスト→トレーサビリティ検査→翻訳同期→ゼロ文脈レビューの順に並ぶ

### Requirement: Git branch and per-task commit workflow during apply
対象プロジェクトが Git バージョン管理下の場合、`ddd-driven` スキーマと `ddd-workflow` スキルは、最初のタスクの前に作業ブランチ作成をユーザーへ相談して propose 後の計画アーティファクトをコミットし、完了タスクごとに 1 コミットを作成するよう `openspec-apply` に指示しなければならない（SHALL）。非 Git プロジェクトはこれらの Git 手順を省略しなければならない（SHALL）。

#### Scenario: Git workflow applies only to Git-managed repositories
- **GIVEN** `ddd-driven` スキーマ下で `openspec-apply` の準備ができた変更
- **WHEN** タスク実行前後の Git 管理指示を評価する
- **THEN** Git 管理下リポジトリはブランチ作成確認・propose 後コミット・1 タスク 1 コミットを実行し、非 Git リポジトリは Git 操作をスキップする

### Requirement: Default OpenSpec skill routing via AGENTS.md
リポジトリルートと `ai-ddd init` 生成プロジェクトは、ユーザーが OpenSpec の省略を明示的に指示した場合にのみ直接ファイル編集を許可し、既定で変更要求を OpenSpec スキルワークフロー（`openspec-explore`, `openspec-propose`, `openspec-update-change`, `openspec-apply-change`, `openspec-sync-specs`, `openspec-archive-change`）へ変換する `AGENTS.md` を提供しなければならない（SHALL）。

#### Scenario: Direct edits require explicit OpenSpec opt-out
- **GIVEN** ルートまたは生成された `AGENTS.md` を含むリポジトリ
- **WHEN** ユーザーが OpenSpec スキル名や明示的オプトアウトを述べずにコードまたは文書の変更を要求する
- **THEN** エージェントは対応する OpenSpec スキルワークフローへ要求をルーティングし、明示的オプトアウト時のみ OpenSpec なしの直接編集を行う

### Requirement: Five-stage DDD-enriched OpenSpec schema with test planning
`ddd-driven` スキーマは `proposal`、`specs`、`design`、`test-plan`、`tasks` の 5 段階成果物グラフを定義しなければならない（SHALL）。`test-plan` は `specs` と `design` に依存し、`tasks` は `specs`・`design`・`test-plan` に依存しなければならない（MUST）。DDD の戦略・戦術要件と試験計画要件を成果物の instruction とテンプレートに組み込む。`design` instruction とテンプレートは、集約のカプセル化、Factory の新規生成と再構築の分離、Entity の同一性比較、値オブジェクトの不変性と自己検証、ドメインイベントのライフサイクル、および集約をまたぐ整合性の結果整合方針を必須項目として含めなければならない（MUST）。

#### Scenario: Schema validates cleanly with OpenSpec CLI
- **GIVEN** `schemas/ddd-driven/` またはターゲットリポジトリの `openspec/schemas/ddd-driven/` にあるスキーマ
- **WHEN** `openspec schema validate ddd-driven` を実行する
- **THEN** OpenSpec はスキーマと 5 つのテンプレート（`proposal.md`、`spec.md`、`design.md`、`test-plan.md`、`tasks.md`）を有効と報告する

#### Scenario: Artifact dependency order includes test planning
- **GIVEN** `ddd-driven` で作成した新規変更
- **WHEN** `openspec status --change <name> --json` を実行する
- **THEN** `test-plan` の依存は `specs` と `design`、`tasks` の依存は `specs`・`design`・`test-plan` として報告される

#### Scenario: Design template demands tactical model integrity
- **GIVEN** `ddd-driven` の `design.md` テンプレートと instruction
- **WHEN** 新しい変更の設計を作成する
- **THEN** 集約の境界とカプセル化、Factory の生成/再構築分離、Entity 同一性、値オブジェクトの自己検証、イベントの発行・クリア、および補償/結果整合の方針を記述する欄が存在する

### Requirement: Schema versioning
`ddd-driven` スキーマは互換性のない成果物グラフ・テンプレート変更のたびにバージョン番号を増分しなければならず（SHALL）、本変更でバージョン `4` とする。`ai-ddd verify` はターゲットに配置されたスキーマのバージョンが CLI 同梱版より古い場合に警告しなければならない（SHALL）。

#### Scenario: Outdated schema copy in a target project
- **GIVEN** スキーマ `version: 3` 以下が配置されたターゲットプロジェクト
- **WHEN** CLI 同梱スキーマが `version: 4` の `ai-ddd verify --target <dir>` を実行する
- **THEN** 古いスキーマバージョンと `ai-ddd install-schema` による更新方法が警告として出力される

### Requirement: Language, structure, and traceability conventions in templates
`ddd-driven` のテンプレートと `ddd-workflow` スキルは、基調言語（`locale.base`）文書＋サポート言語（`locale.supported`）派生翻訳の作成規約、4 層の戦術的パターン別×集約サブフォルダ細分化規約（`domain/{entities,value_objects,services,repositories,shared}`、`application/{services,ports,dtos}`、`infrastructure/{repositories,gateways,mappers,drivers}`、`presentation/{controllers,views,i18n}`）、および `REQ`/`SCN`/`UT`/`IT` の ID 記法を明示しなければならない（SHALL）。さらに、`OrderLine` のような集約内部要素を Entity と Value Object のどちらとしてモデル化するかを UL とコードで一致させ、仕様には内部クラス名・エラーコード・フレームワーク名・SQL/HTTP 詳細を記載しない規約を明示しなければならない（MUST）。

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

### Requirement: Verification evidence convention in schema and project configuration
`ddd-driven` スキーマ、その `tasks.md` テンプレート、および `ddd-workflow` スキルは、検証結果を主張するタスクに `[verify]` を付与し、`README.md` と `check.sh`/`result.txt` または `review.md` を含む `openspec/changes/<change>/evidence/<task-id>/` を要求しなければならない（SHALL）。ルートの `spec-driven` プロジェクトと `ai-ddd init` が生成する全プロジェクトは同じルールを `openspec/config.yaml` に記録し、生成 `AGENTS.md` にも明記しなければならない（SHALL）。証跡はタスクとともにコミットし、アーカイブ時に変更せず保持しなければならない（SHALL）。

#### Scenario: Tasks template shows verify tag and evidence layout
- **GIVEN** `ddd-driven` の `tasks.md` テンプレートと instruction
- **WHEN** 変更のタスクを作成する
- **THEN** 検証タスクは `- [ ] <id> [verify] ...` 形式を使い、必須出力として `evidence/<task-id>/README.md`、`check.sh`、`result.txt`、`review.md` が明記される

#### Scenario: Root project configuration enforces evidence
- **GIVEN** ルートの `spec-driven` プロジェクトの `openspec/config.yaml`
- **WHEN** `openspec-apply-change` が `[verify]` タスクを実行する
- **THEN** プロジェクトルールと apply ガイダンスは証跡ディレクトリ、タスクコミット参照、および再現可能な `check.sh` またはファイル別 `review.md` を要求する

#### Scenario: Generated project receives the same evidence convention
- **GIVEN** `ddd-driven` スキーマで `ai-ddd init` したプロジェクト
- **WHEN** その `openspec/config.yaml` と `AGENTS.md` をルートプロジェクトの規約と比較する
- **THEN** 同じ `[verify]` タグ、`evidence/<task-id>/` レイアウト、README ラベル、タスクとのコミット、アーカイブ保持、および `ai-ddd evidence --check` コマンドが記録されている

### Requirement: Provisional external specifications section in design template
`ddd-driven` の `design.md` テンプレートはスキーマバージョン `4` を維持したまま、暫定の振る舞い設定キー、優先順位（`env > config > default`）、起動時反映、`presentation/i18n/` UI 文言境界、TODO ID、およびクリーンアップ解決結果を記録する `## Provisional External Specifications` セクションを含まなければならない（SHALL）。

#### Scenario: Design template includes provisional specifications section
- **GIVEN** `schemas/ddd-driven/templates/design.md` および同期された各リファレンス例のコピー
- **WHEN** テンプレートおよび `schema.yaml` を検査したとき
- **THEN** `design.md` に `## Provisional External Specifications` が含まれ、`schema.yaml` はバージョン `4` のままである
