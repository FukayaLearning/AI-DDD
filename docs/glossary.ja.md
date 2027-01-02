<!-- ai-ddd-translation: source=glossary.md sha256=25f8362e2bfac385248de3d493a26813e979bf1741a42a7b83435a679d4e6d77 locale=ja -->

# 用語集

本文書は、プラットフォーム固有用語（USDM、要求、課題、要件・仕様、設計など）の確認が必要になったときに最初に参照する場所である。AI-DDD プラットフォームの語彙を定義し、Bounded Context のドメイン用語は意図的に定義しない。

## 2 層の語彙

AI-DDD は語彙を 2 層で管理する。

| 層 | 場所 | ここに載せるもの |
| :--- | :--- | :--- |
| プラットフォームのメタ用語 | `docs/glossary.md`（英語基調）と本文書 | AI-DDD プラットフォーム、OpenSpec ワークフロー、DDD の概念、プラットフォームが使うツールとエージェントに関する用語 |
| Bounded Context のドメイン用語 | 生成プロジェクトの `docs/domain/ubiquitous-language.md`、およびリファレンス実装（[TypeScript](../examples/typescript/docs/domain/ubiquitous-language.md)、[Python](../examples/python/docs/domain/ubiquitous-language.md)、[Go](../examples/go/docs/domain/ubiquitous-language.md)、[Rust](../examples/rust/docs/domain/ubiquitous-language.md)） | 1 つの Bounded Context の中だけで意味を持つドメイン固有名詞 |

用語集はドメイン固有名詞を定義してはならない。ユビキタス言語（UL）を Bounded Context のドメイン用語の唯一の正とする。ドメイン用語が必要な場合は、該当するコンテキストの UL へのリンクを辿り、ここに定義を重複させない。

## プラットフォームのメタ用語

### 表現方法の対応（要求工学・USDM・AI-DDD）

| 層 | Term ID | 一般的な要求工学（IPA 等）の概念（参考） | USDM での位置づけ（参考） | AI-DDD での表現方法 |
| :--- | :--- | :--- | :--- | :--- |
| 要求 | `Request` | ステークホルダーの要求・ニーズ（「〜したい」） | 要求階層（上位「要求」＋理由） | `docs/issues/ISS-*.md` の `## 要求` / GitHub Issue |
| *(課題)* | `Issue` | 管理すべき問題・不具合・変更ニーズ | USDM の構成要素ではない（プロジェクト運用単位） | `docs/issues/ISS-<NNNN>-<TYPE>.md` / GitHub Issue |
| 要件 | `Requirement` | 要件（システムが満たすべき合意済みの What） | USDM の要求要素を OpenSpec へ再構成したもの（USDM の要求と同義ではない） | `spec.md` の `### Requirement:`（`REQ-...`）ブロック |
| 仕様 | `Specification` | 外部仕様（具体的な振る舞い・入出力・制約） | 仕様（要求を実現する具体的な振る舞い） | `spec.md` 内で SHALL/MUST で記述する規範的な振る舞い・条件・制約（内部仕様は `design.md`） |
| シナリオ | `Scenario` | 受け入れ・検証用の具体例 | USDM の構成要素ではない（USDM の仕様とは別の検証例） | `spec.md` の要件配下の `#### Scenario:`（GIVEN/WHEN/THEN） |
| 設計 | `Design` | 設計（要件・仕様をどう実現するかの How） | USDM の外側（設計工程） | `openspec/changes/*/design.md` |

*注: 本表は AI-DDD における表現方法の整理を目的とした参考対応であり、厳密な同義・1対1対応ではない。特に、USDM の「要求」≠ OpenSpec の `Requirement`、USDM の「仕様」≠ OpenSpec の `Scenario` である。*

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | 要求・理由・説明・仕様に加え、要求の階層、仕様グループ、カテゴリ、ラベル等で構造化する要求仕様記述手法（清水吉男氏提唱）。GIVEN/WHEN/THEN や SHALL/MUST は USDM 固有の記法ではない。AI-DDD では USDM の「要求を検証可能な仕様へ構造化する」考え方を取り入れつつ、記述形式として OpenSpec（`### Requirement:` + SHALL/MUST + `#### Scenario:`）を採用する。 |
| Request | 要求 | ステークホルダーの「〜してほしい」というニーズ・要望（一般的な要求工学の要求や USDM の上位「要求」に相当する概念）。未整理・主観的な状態を含み、課題の起点になり得る。 |
| Issue | 課題 | 要求や観測された不具合・品質改善・文書整備などの変更ニーズを管理する AI-DDD の運用単位（USDM の構成要素ではない）。GitHub Issue で議論され、`docs/issues/ISS-<NNNN>-<TYPE>.md` として記録される。[issue rules](issue-rules.md) を参照。 |
| Requirement | 要件 | システムが「何を満たすべきか（What）」として合意した必須条件・契約。AI-DDD では USDM の要求要素を OpenSpec の `### Requirement:` ブロックおよび SHALL/MUST 文として再構成する（表現上の対応であり、USDM の要求そのものと同義ではない）。 |
| Specification | 仕様 | 要件を満たすための具体的な振る舞い・入出力・条件・制約を、検証可能な粒度で定義したもの。AI-DDD では `spec.md` 内に SHALL/MUST で記述する規範的な振る舞い・条件・制約として表し、`#### Scenario:` の検証例とは区別する（内部仕様は `design.md` に記録する）。 |
| Requirement Specification | 要件・仕様書 | 課題から導かれる要件（What）、外部仕様（規範的な振る舞い・条件・制約）、および検証シナリオをまとめて記述した成果物。AI-DDD では `openspec/specs/**/spec.md` がこれに当たる。 |
| Scenario | シナリオ | 要件・仕様を検証するための具体例（`#### Scenario:`）。GIVEN/WHEN/THEN で記述する。USDM の仕様や規範文（SHALL/MUST）そのものではなく、受け入れ基準・テストの根拠となる例である。 |
| Design | 設計 | 要件・仕様を「どう実現するか（How）」。アーキテクチャ、モジュール配置、内部仕様、技術判断、トレードオフを `design.md` に記録する。 |
| Change | 変更 | `openspec/changes/<name>/` に置かれる OpenSpec の作業単位。proposal、delta specs、design、tasks を持つ。 |
| Evidence | 証跡 | `[verify]` タスクの結果を証明する `evidence/<task-id>/` の成果物。`README.md` と `check.sh` + `result.txt`、または `review.md` を持つ。[change evidence](../openspec/specs/change-evidence/spec.md) を参照。 |
| Traceability | トレーサビリティ | 課題から proposal、要件、シナリオ、試験ケース、テスト、実装注記までの連鎖（`ISS-` → `REQ-` → `SCN-` → `UT-`/`IT-` → `@implements`）。 |
| Loop Engineering | ループエンジニアリング | 決定論的な CLI 状態管理、チェックポイント、自動検証ゲート、明示的な人間レビュー境界を備えた、複数変更・自律型の AI 開発ワークフロー。 |
| HITL | Human-in-the-Loop (HITL) | 人間が単一の OpenSpec 変更ごとにレビュー・承認してマージするレビューモード。 |
| HOTL | Human-on-the-Loop (HOTL) | 事前に目標とパラメーターを人間と合意し、AI が EPIC や release などのバッチ単位で自律実行・チェックポイント記録を行い、バッチ境界で人間がレビューするレビューモード。 |
| HOOTL | Human-out-of-the-Loop (HOOTL) | 人間と合意した親ゴールと厳格な自動ゲートのもとで AI が自律実行し、人間は課題の流入・完了・エスカレーションを監視するレビューモード。 |
| Execution Profile | 実行プロファイル | ワークフロー実行に対するレビューモード（`HITL` / `HOTL` / `HOOTL`）、レビュー単位、マージ権限、ループ上限、レポート要件の組み合わせ。 |
| Batch Branch | バッチブランチ | 複数の OpenSpec 変更をまとめて統合・`HOTL` バッチレビューする EPIC または release ブランチ。明示的かつ監査可能な条件下でのみ `1 PR = 1 change` の例外対象となる。 |
| Provisional Specification | 暫定仕様 | 保留可能な外部向け仕様を、設定変更可能な暫定デフォルト値（環境変数または設定ファイルで上書き可能）と TODO 記録で実装し、人間待ちで開発ループを止めないようにする手法。 |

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
