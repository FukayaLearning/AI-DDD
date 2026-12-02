<!-- ai-ddd-translation: source=glossary.md sha256=9ec6f1a11c2bdf516ca33fa760679495f94b1a58f834fd9e0f69c2ddcc3f151b locale=ja -->

# 用語集

本文書は、プラットフォーム固有用語（USDM、要求、課題、要件・仕様、設計など）の確認が必要になったときに最初に参照する場所である。AI-DDD プラットフォームの語彙を定義し、Bounded Context のドメイン用語は意図的に定義しない。

## 2 層の語彙

AI-DDD は語彙を 2 層で管理する。

| 層 | 場所 | ここに載せるもの |
| :--- | :--- | :--- |
| プラットフォームのメタ用語 | `docs/glossary.md`（英語マスター）と本文書 | AI-DDD プラットフォーム、OpenSpec ワークフロー、DDD の概念、プラットフォームが使うツールとエージェントに関する用語 |
| Bounded Context のドメイン用語 | 生成プロジェクトの `docs/domain/ubiquitous-language.md`、およびリファレンス実装（[TypeScript](../examples/typescript/docs/domain/ubiquitous-language.md)、[Python](../examples/python/docs/domain/ubiquitous-language.md)、[Go](../examples/go/docs/domain/ubiquitous-language.md)、[Rust](../examples/rust/docs/domain/ubiquitous-language.md)） | 1 つの Bounded Context の中だけで意味を持つドメイン固有名詞 |

用語集はドメイン固有名詞を定義してはならない。ユビキタス言語（UL）を Bounded Context のドメイン用語の唯一の正とする。ドメイン用語が必要な場合は、該当するコンテキストの UL へのリンクを辿り、ここに定義を重複させない。

## プラットフォームのメタ用語

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | 各要求を GIVEN/WHEN/THEN で書かれた検証可能なシナリオと対にし、規範文を SHALL/MUST で記述する仕様記法。ルートの `openspec/specs/**/spec.md` がこの記法を使う。 |
| Request | 要求 | 人間の「〜してほしい」という要望。要求階層の最上位であり、課題の発生源になる。 |
| Issue | 課題 | 要求から導かれる現状の問題・欠落。GitHub Issue で議論され、`docs/issues/ISS-<NNNN>-<TYPE>.md` として記録される。[issue rules](issue-rules.md) を参照。 |
| Requirement Specification | 要件・仕様 | 課題から導かれる観測可能な振る舞いの契約。`### Requirement:` ブロックと `#### Scenario:` の例、SHALL/MUST 文で書かれる。 |
| Design | 設計 | 要件をどう実現するか。アーキテクチャ、モジュール配置、技術判断、トレードオフを `design.md` に記録する。 |
| Requirement | 要件 | 仕様の中の 1 つの規範文（`### Requirement:`）。要求は人間のニーズ、要件はそれを満たす仕様レベルの契約である。 |
| Scenario | シナリオ | 要件の下に置かれる検証可能な例（`#### Scenario:`）。GIVEN/WHEN/THEN で記述する。 |
| Change | 変更 | `openspec/changes/<name>/` に置かれる OpenSpec の作業単位。proposal、delta specs、design、tasks を持つ。 |
| Evidence | 証跡 | `[verify]` タスクの結果を証明する `evidence/<task-id>/` の成果物。`README.md` と `check.sh` + `result.txt`、または `review.md` を持つ。[change evidence](../openspec/specs/change-evidence/spec.md) を参照。 |
| Traceability | トレーサビリティ | 課題から proposal、要件、シナリオ、試験ケース、テスト、実装注記までの連鎖（`ISS-` → `REQ-` → `SCN-` → `UT-`/`IT-` → `@implements`）。 |

## DDD 戦略用語

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| Bounded Context | 境界づけられたコンテキスト | 1 つのドメインモデルと 1 つのユビキタス言語が単一の意味を持つ境界。AI-DDD ではプラットフォーム規約として 1 リポジトリ = 1 Bounded Context とする。 |
| Ubiquitous Language | ユビキタス言語 | Bounded Context 内でドメイン専門家とコードが共有するドメイン語彙。`docs/domain/ubiquitous-language.md` に記録し、ドメイン用語の唯一の正とする。 |
| Context Map | コンテキストマップ | Bounded Context 間の関係を表した地図。`docs/domain/context-map.md` に記録する。 |
| Subdomain | サブドメイン | 問題空間の部分。Core、Supporting、Generic に分類する。 |
| Shared Kernel | 共有カーネル | 2 つの Bounded Context が意図的に共有するモデルの部分集合。コンテキスト内のユーティリティコードではない。 |
| Anti-Corruption Layer | 腐敗防止層（ACL） | 別コンテキストのモデルから自コンテキストのモデルを守る翻訳境界。 |

## DDD 戦術用語

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| Aggregate | 集約 | 一緒に変更しなければならないエンティティと値オブジェクトをまとめた整合性の境界。 |
| Aggregate Root | 集約ルート | 集約にアクセスし変更するための唯一の入口。 |
| Entity | エンティティ | 属性ではなく同一性で等価性が決まるオブジェクト。 |
| Value Object | 値オブジェクト | 同一性を持たず、属性で定義される不変のオブジェクト。 |
| Domain Event | ドメインイベント | ドメインで意味のある出来事の記録。状態遷移の成功後に発行する。 |
| Repository | リポジトリ | 集約の取得と保存のための、ドメインが所有する永続化抽象。 |
| Domain Service | ドメインサービス | エンティティや値オブジェクトに自然に属さないドメイン操作。 |
| Factory | ファクトリ | ドメインの不変条件を強制する生成・再構成の入口。 |
| UseCase | ユースケース（アプリケーションサービス） | OpenSpec のシナリオと 1 対 1 に対応し、`@implements REQ-...` で注記されるアプリケーション層のオーケストレーション。 |
| Port | ポート | 外部システム向けのアプリケーション層のインターフェース。インフラストラクチャが実装する。 |
| Adapter | アダプター | ポートのインフラストラクチャ実装。ゲートウェイやリポジトリを含む。 |
| DTO | DTO（データ転送オブジェクト） | ドメインの内部を露出せずに層の境界を越えるためのデータ専用オブジェクト。 |
| Domain Error | ドメインエラー | ドメインの不変条件違反を表す型付きの値。インフラストラクチャエラーとは区別する。 |
| Optimistic Concurrency | 楽観的並行性 | バージョン属性に基づく競合検出。通常は集約の永続化時に検査する。 |

## ツールとエージェント

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| OpenSpec | OpenSpec | 変更の作成、仕様の検証、完了作業のアーカイブを行う、仕様駆動のワークフローと CLI。 |
| ddd-driven | ddd-driven | 本プラットフォームのカスタム OpenSpec スキーマ。proposal → specs → design → test-plan → tasks の流れに、DDD の戦略・戦術契約を埋め込む。 |
| ai-ddd | ai-ddd | プロジェクト初期化、ガバナンス検証、トレーサビリティマトリクス生成、roadmap と証跡の検査を行う、ゼロ依存の Node.js CLI。 |
| Claude Code | Claude Code | OpenSpec の変更を執筆・実装するために使う AI コーディングエージェント。 |
| Antigravity | Antigravity | プラットフォームのエージェントスキル配布が対応する AI コーディング環境。 |
| Hermes Agent | Hermes Agent | プラットフォームのエージェントスキル配布が対応する AI エージェント。 |
| GitHub Copilot | GitHub Copilot | プラットフォームのエージェントスキル配布が対応する AI コーディング支援ツール。 |
| Main Agent | メインエージェント | proposal から実装までコンテキストを維持して成果物を執筆するエージェントの役割。 |
| Execution Subagent | 実行サブエージェント | 機械的なビルド、検証、カバレッジ、結合テストの実行を担うエージェントの役割。 |
| Independent Review Subagent | 独立レビューサブエージェント | 事前コンテキストを持たずにファイルを監査し、仕様・ユビキタス言語・ガバナンスに焦点を当てるエージェントの役割。 |
