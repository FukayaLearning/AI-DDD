<!-- ai-ddd-translation: source=spec.md sha256=82b362447e479cfb48846e73784bbe6bf87f578ac063347b31931f7248780b7d locale=ja -->

# loop-engineering 仕様書

## Purpose

第一級の HITL、HOTL、HOOTL レビューモードと実行プロファイル、マルチエージェント向け専用ループスキル、決定的なループ状態とチェックポイント管理、PR メタデータラベル付き統一構造化レポート、およびプラットフォーム用語集登録を定義する。

## Requirements

### Requirement: First-class review modes and execution profiles
プラットフォームは、`HITL`、`HOTL`、`HOOTL` を、それぞれ異なる作業単位・レビュー境界・人間の責務を持つ第一級のレビューモードとして定義しなければならない（MUST）。モード選択は起動されたスキルと作業単位によって決定されなければならない（`openspec-propose` は `HITL`、`loop-hotl` は `HOTL`、`loop-hootl` は `HOOTL`）。

#### Scenario: HITL mode maps to single-change review
- **GIVEN** 開発者が1つの change に対して通常の OpenSpec ワークフローを起動する
- **WHEN** 実行プロファイルが記録される
- **THEN** レビューモードは `HITL` となり、レビュー境界はその単一 change になる

#### Scenario: HOTL mode maps to EPIC or release batch review
- **GIVEN** 開発者が EPIC または release バッチに対して `loop-hotl` スキルを起動する
- **WHEN** 実行プロファイルが初期化される
- **THEN** レビューモードは `HOTL` となり、最初に人間と目標をすり合わせ、バッチ境界で人間がレビューする

#### Scenario: HOOTL mode maps to autonomous parent-goal execution
- **GIVEN** 開発者が自律的な親目標に対して `loop-hootl` スキルを起動する
- **WHEN** 実行プロファイルが初期化される
- **THEN** レビューモードは `HOOTL` となり、人間は Issue の起票・完了・例外を観測する

### Requirement: Dedicated loop skills and multi-agent distribution
プラットフォームは、既存の OpenSpec スキルを置き換えることなく、併置される専用の `loop-hotl` および `loop-hootl` スキルを提供しなければならない（MUST）。両スキルはルートリポジトリにインストールされ、`ai-ddd init` によって選択されたすべての AI ツールのスキルディレクトリ（`.agents/skills/`、`.claude/skills/`、`.github/skills/`、`.hermes/skills/`）へ配布され、かつ `examples/*` とドリフトなしで同期されなければならない。

#### Scenario: Project initialization deploys loop skills to selected tools
- **GIVEN** `ai-ddd init --tools antigravity,claude,hermes,github-copilot` で新しいプロジェクトが初期化される
- **WHEN** 初期化が完了する
- **THEN** 選択された各ツールのスキルディレクトリ配下に `ddd-workflow`、`loop-hotl`、`loop-hootl` の `SKILL.md` が存在する

#### Scenario: Drift check detects out-of-sync loop skills
- **GIVEN** example リポジトリの `loop-hotl/SKILL.md` または `loop-hootl/SKILL.md` が変更または欠落している
- **WHEN** `node scripts/check-drift.mjs` が実行される
- **THEN** スクリプトは終了コード 1 で終了し、ドリフトまたは欠落したスキルファイルを報告する

### Requirement: Deterministic loop state and checkpoint management
CLI は `docs/loops/<run-id>/state.json` 配下のループ状態を決定的に管理するため、`ai-ddd loop init`、`ai-ddd loop checkpoint`、`ai-ddd loop report`、`ai-ddd loop check` を提供しなければならない（MUST）。状態レコードは、複数 change のループがセッション境界を越えて再開できるよう、`runId`、`mode`、`reviewUnit`、`branch`、`baseBranch`、`status`、`changes`、`provisionalTodos`、`risks`、`checkpoints` を保持しなければならない。

#### Scenario: Initializing a loop run creates valid state
- **GIVEN** 有効な `run-id`、レビューモード（`HITL`、`HOTL`、または `HOOTL`）、レビュー単位、ブランチ、ベースブランチがある
- **WHEN** `ai-ddd loop init --run-id <id> --mode <mode> --unit <unit>` が実行される
- **THEN** `docs/loops/<run-id>/state.json` が status `active` および空の追跡リストで作成される

#### Scenario: Recording a checkpoint updates loop progress
- **GIVEN** `docs/loops/<run-id>/state.json` に初期化済みのループ実行が存在する
- **WHEN** `ai-ddd loop checkpoint --run-id <id> --change <name> --status <status>` が実行される
- **THEN** `state.json` の change エントリとタイムスタンプ付きチェックポイントが追加または更新される

#### Scenario: Invalid mode or malformed state fails validation
- **GIVEN** 無効な `--mode` 値、または必須フィールドを欠く `state.json` がある
- **WHEN** `ai-ddd loop init` または `ai-ddd loop check` が実行される
- **THEN** コマンドは終了コード 1 で終了し、具体的なバリデーションエラーを報告する

### Requirement: Unified structured report and PR metadata labels
`ai-ddd loop report` は `state.json` から `docs/loops/<run-id>/report.md` を生成しなければならない（MUST）。レポートには、対象 change 一覧、仕様差分の要約、暫定判断/TODO、検証エビデンスへのリンク、プロダクトの振る舞いの要約、Issue の流れの要約、未解決のリスクを含め、`docs/reviews/` 規約と整合させる。また、PR 説明用のメタデータラベル（`Mode: <HITL|HOTL|HOOTL>` および `Review-Unit: <unit>`）を出力しなければならない。

#### Scenario: Generating a HOTL batch report produces all required sections
- **GIVEN** 記録済みの change、暫定 TODO、リスク、チェックポイントを含むループ実行がある
- **WHEN** `ai-ddd loop report --run-id <id>` が実行される
- **THEN** すべての必須セクションと PR メタデータラベル `Mode:` および `Review-Unit:` を含む `docs/loops/<run-id>/report.md` が生成される

#### Scenario: Report check passes when state and report are consistent
- **GIVEN** 有効な `docs/loops/<run-id>/state.json` と生成済みの `report.md` を持つリポジトリがある
- **WHEN** `ai-ddd loop check --target .` が実行される
- **THEN** コマンドは終了コード 0 で終了し、PASS サマリーを報告する

### Requirement: Platform glossary registration for loop engineering terms
プラットフォーム用語集（`docs/glossary.md` および `docs/glossary.ja.md`）は、翻訳ヘッダーを同期した状態で `Loop Engineering`、`HITL`、`HOTL`、`HOOTL`、`Execution Profile`、`Batch Branch`、`Provisional Specification` を定義しなければならない（MUST）。

#### Scenario: Glossary check passes with new loop engineering terms
- **GIVEN** 7つの新しいプラットフォーム用語が `docs/glossary.md` と `docs/glossary.ja.md` に追加され、日本語 sibling が再スタンプされている
- **WHEN** `ai-ddd glossary --check --target .` が実行される
- **THEN** コマンドは欠落・陳腐化エラー 0 件で終了コード 0 で終了する

### Requirement: GitFlow branch strategy, incremental sync, and HOOTL merge authority
プラットフォームは GitFlow 形式（`feature/*` -> `develop` -> `release/*` -> `<baseBranch>`）を規定し、`release` を `HOTL` 最終人間レビュー単位、`epic/*` を内部統合とする。`loop-hotl` は feature マージ前に `openspec sync` を実行し、HOOTL ベースブランチマージは厳格ゲートと監査ログを伴う `git.hootlMergePolicy` に従う。

#### Scenario: Git policy and loop skills describe GitFlow release review unit
- **GIVEN** `docs/git-policy.md`、`skills/loop-hotl/SKILL.md`、`skills/loop-hootl/SKILL.md`
- **WHEN** 文書を検査する
- **THEN** `develop` が `release` のソースであること、`release` が最終人間レビュー単位であること、feature ごとの `openspec sync`、および `git.hootlMergePolicy` が記載されている

### Requirement: Independent review cycles and loop exit criteria
ループエンジンは `recordReviewCycle` で独立サブエージェントのレビュー／修正サイクルを記録（`iterations` および変更ごとのリトライ回数を加算）し、`evaluateExitCriteria` で終了判定を行わなければならない（SHALL）。決定論的チェックがすべて成功し、ブロッキング指摘が 0 件となり、レポートが完成している場合のみ終了できる（MUST）。

#### Scenario: Exit blocked until all criteria hold
- **GIVEN** `deterministicPassed: true`、`blockingFindings: 1`、`reportComplete: true`
- **WHEN** `evaluateExitCriteria` を実行したとき
- **THEN** 残存するブロッキング指摘を理由に `canExit: false` を返す

### Requirement: Mode-specific merge authority helper
`getMergeAuthority` は `ISS-0057#4` を適用する単一のヘルパーでなければならない（SHALL）。`HITL` はすべての変更で人間マージを要求し、`HOTL` は内部の feature/EPIC ブランチへの AI マージを許可しつつ release/ベースブランチで人間承認を要求し、`HOOTL` は `git.hootlMergePolicy.enabled` と厳格 CI がともに有効な場合のみベースへの AI マージを許可する。

#### Scenario: Merge authority respects mode and target branch
- **GIVEN** デフォルト設定（`git.hootlMergePolicy.enabled: false`）
- **WHEN** `getMergeAuthority` で `HITL`、`HOTL`（`epic/foo` と `master`）、`HOOTL`（`master`）を評価したとき
- **THEN** `HITL` は人間、`HOTL` は `epic/foo` で AI・`master` で人間、`HOOTL` は有効化まで自律マージ不可となる

### Requirement: Run budgets, kill switch, and safe rollback
プラットフォームは設定可能な `loop` 予算（`maxChanges`、`maxIterations`、`maxRetriesPerChange`）とリポジトリの停止／キルスイッチ（ファイルまたは環境変数）を `evaluateLoopGuard` と `setKillSwitch` で管理しなければならない（SHALL）。`planRollback` は非破壊的な `git revert` 計画を生成し、指定時に実行し、`state.rollbacks` および監査 JSONL ログへ記録しなければならない（SHALL）。

#### Scenario: Guard blocks paused runs or exceeded budgets
- **GIVEN** 停止ファイルが存在する、または `AI_DDD_LOOP_PAUSE=1`、または `iterations` が `maxIterations` を超えたアクティブなループ
- **WHEN** `evaluateLoopGuard` を実行したとき
- **THEN** ブロック理由を明示して `allowed: false` を返す

### Requirement: HOOTL sub-issue guardrail command
CLI は `ai-ddd loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text>` を提供し、任意の `--max-per-parent` / `--max-per-loop` で `checkSubIssueCreation` を実行し、ブロックまたはエスカレーション時に非ゼロ終了しなければならない（SHALL）。`skills/loop-hootl/SKILL.md` は委任 Sub-Issue の来歴、重複排除、件数上限、および `roadmap --flow` 観測手順を記載しなければならない（SHALL）。

#### Scenario: CLI blocks duplicate or capped sub-issue creation
- **GIVEN** 一致する兄弟 Sub-Issue または上限到達済みの親課題
- **WHEN** `ai-ddd loop sub-issue-check` を実行したとき
- **THEN** 終了コード 1 で重複またはエスカレーション理由を出力する
