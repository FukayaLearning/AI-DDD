<!-- ai-ddd-translation: source=../../../../specs/provisional-specs/spec.md sha256=251460940b656edd93011bf562f61b5211b07b7b3dad3bad7ed763876787d88a locale=ja -->

# provisional-specs Specification

## 目的

AI 開発ループが未確定仕様を分類し、暫定的な外部振る舞い設定を起動時に解決（`env > config file > default`）し、`presentation/i18n/` の文言境界を守りながら人間の確定後に暫定 TODO を整理する手順を定義する。

## ADDED Requirements

### Requirement: Decision classification and blocking escalation rules
プラットフォームは `DECISION_CLASSES` を通じて未確定判断を `internal`、`external-deferrable`、`blocking` に分類しなければならない（SHALL）。不可逆なデータ変更、セキュリティ／法務制約、または仕様衝突のみを `blocking` としてエスカレーションし（MUST）、`external-deferrable` 項目は設定可能な暫定デフォルトと TODO 記録で継続しなければならない（MUST）。

#### Scenario: Blocking vs deferrable classification is explicit
- **GIVEN** `src/provisional.js` がエクスポートする `DECISION_CLASSES` 定数
- **WHEN** 呼び出し元が有効な判断分類を確認したとき
- **THEN** `internal`、`external-deferrable`、`blocking` が含まれている

### Requirement: Startup configuration precedence resolution
`resolveConfigValue` および `loadProvisionalConfig` は、起動時に厳密な優先順位 `environment variable > configuration file > built-in default` で振る舞いパラメーターを解決しなければならない（SHALL）。空文字または未設定の環境変数は設定ファイル、続いて組み込みデフォルトへフォールバックし、選択した `source`（`env`、`config`、`default`）を返さなければならない（MUST）。

#### Scenario: Precedence selects env over config over default
- **GIVEN** `envKey`、`configKey`、`defaultValue` を持つ暫定パラメーター
- **WHEN** 環境変数と設定ファイルの両方がある場合、設定ファイルのみの場合、いずれも未設定の場合で `resolveConfigValue` を実行したとき
- **THEN** それぞれ `{ value, source: "env" }`、`{ value, source: "config" }`、`{ value, source: "default" }` を返す

### Requirement: Boundary between UI copy and behavioral config
`validateProvisionalBoundary` は UI 文言を `presentation/i18n/` カタログ（TODO 追跡付きの暫定エントリ）に分類し、環境変数／設定ファイルの上書きは振る舞いの閾値、フィーチャーフラグ、外部契約パラメーターに限定しなければならない（SHALL）。UI 文言を環境変数バックアップ付きの暫定キーとして登録しようとした場合は、対処可能なメッセージで検証を失敗させなければならない（MUST）。

#### Scenario: UI copy configured as env override is rejected
- **GIVEN** `boundary: "ui-copy"` かつ非空の `envKey` を持つ暫定エントリ
- **WHEN** `validateProvisionalBoundary` で検証したとき
- **THEN** UI 文言を `presentation/i18n/` で管理するよう案内する `ok: false` を返す

### Requirement: Provisional TODO cleanup lifecycle
`resolveProvisionalTodo` および `ai-ddd loop todo-resolve` は、`docs/loops/<run-id>/state.json` 内の未解決 TODO を `promoted-permanent` または `retired-fixed` のいずれかのみでクローズし、`resolution`、`resolvedAt`、および任意の `note` を記録しなければならない（SHALL）。不正な解決値や未知の TODO ID は明示的に失敗させなければならない（MUST）。

#### Scenario: Todo resolution updates loop state and report
- **GIVEN** 未解決の暫定 TODO `TODO-1` を持つループ実行
- **WHEN** `ai-ddd loop todo-resolve --run-id <id> --todo-id TODO-1 --resolution retired-fixed --note "Fixed in copy"` を実行したとき
- **THEN** `state.json` に `resolution: "retired-fixed"`、`resolvedAt`、`note` が記録され、`loop report` のステータス列に `retired-fixed` が表示される

### Requirement: Platform documentation and skill guidance
リポジトリは `docs/provisional-specs.md`（`ai-ddd.config.json` に登録されたスタンプ済み `.ja.md` を含む）を提供し、`skills/ddd-workflow/SKILL.md`、`skills/loop-hotl/SKILL.md`、`skills/loop-hootl/SKILL.md` に判断分類、起動時優先順位、`presentation/i18n/` 境界、`spec-leakage` ルール、クリーンアップ手順を記載してルートおよび全4例へ同期しなければならない（SHALL）。

#### Scenario: Docs and skills cover provisional external specification policy
- **GIVEN** 更新されたリポジトリ文書およびスキルコピー
- **WHEN** `node scripts/check-drift.mjs` と `ai-ddd verify --profile docs --target .` を実行したとき
- **THEN** いずれもドリフトや翻訳エラーなしで成功する
