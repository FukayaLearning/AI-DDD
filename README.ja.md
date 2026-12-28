<!-- ai-ddd-translation: source=README.md sha256=d5612830078b3c90865f123157376c51594db70ad9362e5e3dc4ea11ad4aecf1 locale=ja -->

# AI-DDD — OpenSpec × DDD プラットフォーム

カスタム OpenSpec スキーマ（`ddd-driven`）、Node.js 製の初期化・ガバナンス検査 CLI（`ai-ddd`）、マルチエージェント役割ルール（`skills/ddd-workflow/SKILL.md`）、および **TypeScript / Python / Go / Rust** の 4 言語による **Ordering Bounded Context** のリファレンス実装を組み合わせた、再利用可能な **OpenSpec × ドメイン駆動設計（DDD）** ワークフロー基盤です。

これらの設計判断の背景（Why）については、[`docs/concept.md`](docs/concept.md)（英語基調）および [`docs/concept.ja.md`](docs/concept.ja.md)（日本語版）を参照してください。README は How を、concept は Why を扱います。

## 主要アーキテクチャと原則

- **1 リポジトリ = 1 Bounded Context（プラットフォーム規約）**: これは DDD 一般の規則ではなく、本プラットフォームの規約です。リポジトリ横断の OpenSpec 連携は `docs/domain/context-map.md` に `T.B.D.` として記載し、仕様は `openspec/specs/<bounded-context>/<capability>/spec.md` 配下に配置します。コアドメイン、汎用/支援サブドメイン、および蒸留の判断はコンテキストマップに記録し、共有カーネルはコンテキスト内のユーティリティコードではなくコンテキスト横断のモデル部分集合に限定します。
- **5 段階 `ddd-driven` スキーマ（v4）**: `proposal -> specs -> design -> test-plan -> tasks`。戦略的 DDD（`docs/domain/ubiquitous-language.md`、`docs/domain/context-map.md`）、戦術的 DDD のモデル整合契約（集約カプセル化、create/reconstitute ファクトリ、同一性比較、値オブジェクト検証、ドメインイベントのライフサイクル、補償、楽観ロック）、および設計時テスト計画を組み込みます。
- **モジュール分割 4 層アーキテクチャ**: `domain/shared` + `domain/{entities,value_objects,services,repositories}/<aggregate>`（依存ゼロ・集約分離）、`application/{services,ports,dtos}/<aggregate|shared>`（OpenSpec の `#### Scenario:` と 1 対 1 で対応し `@implements REQ-...` を付与する UseCase）、`infrastructure/{repositories/<aggregate>,gateways/<external-context>,mappers/<aggregate|external-context>,drivers/<technology>}`、`presentation/{controllers,views,i18n}/<resource|shared>`（多言語 Web UI）、および `main`（コンポジションルート）。
- **基調言語 + サポート言語（`--base-locale`, `--supported-locales`）**: 必須の基調言語（`locale.base`、任意の BCP 47 タグ、既定 `en`）と任意のサポート言語（`locale.supported`、既定なし）。基調文書は基調言語で記述し、各サポート言語の翻訳は `i18n/<locale>/`（変更）および `<basename>.<locale>.md`（永続文書）に配置して SHA-256 で陳腐化検査を行います。Web UI は基調言語と全サポート言語のカタログを生成し、基調カタログの SHA-256 ハッシュを `presentation/i18n/translations.lock.json` で追跡します（`ai-ddd i18n stamp` で更新）。既定では基調言語を描画し、`APP_LOCALE` で切り替えられます。`locale.supported` 外の派生ファイル/カタログには非ブロッキング警告 `[Unsupported Translation Locale]` を出力します。
- **トレーサビリティとテスト仕様**: `REQ-` / `SCN-` / `UT-` / `IT-` の各 ID で、仕様、`docs/testing/{unit,integration}/` のテスト仕様（7 分類の異常系チェックリストを含む）、自動テスト、および `@implements` 付き UseCase を `ai-ddd trace` で接続します。
- **`Result<T, E>` エラー処理**: 想定内のドメイン障害・インフラ障害はすべて 4 言語共通で型付きの値として返します。
- **インフラ層の 3 分割**:
  1. 純粋なマッパー / ACL 変換（モック不要で C1 100% 単体テスト）
  2. 最小かつ分岐なしの `infrastructure/drivers/`（生 I/O のみ。`if`/`switch`/`match` 分岐ゼロ）
  3. DI リポジトリと ACL ゲートウェイ（モックドライバで異常系を C1 100% テスト）
- **プレゼンテーション層 Web UI テスト（Mock × ヘッドレスブラウザ）**: DI 注入した Mock UseCase で実際の SSR HTTP サーバーを起動し、ヘッドレス Chromium/Playwright で全 UI・エラー分岐を操作して C1 カバレッジを直接計測します。
- **C1 100% ガバナンス（`ai-ddd verify`）**:
  - インラインのカバレッジ抑止ディレクティブ禁止（`v8 ignore`, `istanbul ignore`, `c8 ignore`, `pragma: no cover`, `#[coverage(off)]`, `//go:build ignore`）
  - 集中設定での除外は `infrastructure/drivers/` と `main` のみ許可（配布形態統合テストで検証）
  - `infrastructure/drivers/` 内の分岐ロジック禁止
  - DDD モデル整合チェック: 集約/値オブジェクトのカプセル化、ドメインイベントの送出または record-only 明示、ユビキタス言語の用語・識別子整合（誤検出対策の設定可能）
- **仕様言語**: 仕様はユビキタス言語で観測可能なドメイン振る舞いを記述し、内部クラス名、エラーコード、フレームワーク名、SQL/HTTP 詳細、描画技術を含めません。
- **3 役割マルチエージェントワークフロー**:
  - **Main Agent**: 連続した文脈での作成（`proposal` から 4 層 TDD 実装まで）
  - **Execution Subagent**（`flash`/`flash_lite`）: 機械的ビルド、`ai-ddd verify`、C1/ブラウザテスト、統合テスト
  - **Independent Review Subagent**（`pro`、事前文脈なし）: 仕様、ユビキタス言語、C1 ガバナンスのファイルのみに基づく独立監査
- **Git ブランチ運用と 1 タスク 1 コミット（`openspec-apply`）**: Git 管理下の場合（非 Git では省略）、`openspec-apply` は Task 1 の前に作業ブランチ作成をユーザーへ確認して propose 後の計画アーティファクトをコミットし、その後は各タスク完了ごとにコミットします。

## リポジトリ構成

- `schemas/ddd-driven/`: カスタム OpenSpec スキーマ（v4）とアーティファクトテンプレート（`proposal.md`, `spec.md`, `design.md`, `test-plan.md`, `tasks.md`）
- `skills/ddd-workflow/SKILL.md`: Antigravity / Claude Code / Hermes Agent / GitHub Copilot へ配布される AI エージェントスキル
- `bin/ai-ddd.js`, `src/`: 依存ゼロの Node.js CLI（`init`, `verify`, `trace`, `doctor`, `pr-scope`, `i18n stamp`, `install-schema`）および 4 言語 × 3 配布形態（`docker`, `binary`, `library`）のスケルトン生成器
- `examples/{typescript,python,go,rust}/`: アーカイブ済み OpenSpec 仕様、ドメイン文書、4 層ソース、単体/ブラウザテスト、統合テストを含む Ordering Bounded Context のリファレンス実装
- `docs/concept.md` / `docs/concept.ja.md`: AI-DDD のコンセプト（Why）。ワークフローとガバナンス選択の設計根拠を説明
- `docs/glossary.md` / `docs/glossary.ja.md`: プラットフォームのメタ用語集（英語基調＋日本語版）。USDM、要求/課題/要件定義/設計の各層、DDD 用語、ツール/エージェントを網羅し、`ai-ddd glossary --check` で検証
- `openspec/`: `AI-DDD` プラットフォーム自身を管理する標準 `spec-driven` OpenSpec ワークスペース

## CLI の使い方

```bash
# Node.js >= 22 で直接実行またはリンク
node bin/ai-ddd.js init \
  --target /path/to/my-context \
  --name my-context \
  --context my-context \
  --lang typescript \
  --dist docker \
  --yes

# レイヤー依存、モジュール構造、翻訳、テスト仕様、トレーサビリティ、drivers/ を検証
node bin/ai-ddd.js verify --target /path/to/my-context

# トレーサビリティマトリクス（docs/traceability/matrix.md）を生成し欠落を検査
node bin/ai-ddd.js trace --target /path/to/my-context --check

# docs/issues/ から docs/roadmap.md と docs/roadmap.ja.md を生成
node bin/ai-ddd.js roadmap --write --target /path/to/my-context

# 課題 ID、front-matter、proposal の Issue: 行、roadmap の鮮度を検証
node bin/ai-ddd.js roadmap --check --target /path/to/my-context

# 用語集の Term ID、翻訳鮮度、相対リンクを検証
node bin/ai-ddd.js glossary --check --target /path/to/my-context

# ローカル検証ツールチェーンとバージョンを確認（必要に応じて --dist docker / --require-all を指定）
node bin/ai-ddd.js doctor --target /path/to/my-context

# PR スコープ（1 PR = 1 変更）とサイズ閾値（50 files / 2000 lines）を検証
node bin/ai-ddd.js pr-scope --target /path/to/my-context --base origin/master
```

`init` のサポートフラグ:
- `--lang`: `typescript` | `python` | `go` | `rust`
- `--dist`: `docker` | `binary` | `library`
- `--base-locale`: 必須の基調言語（BCP 47 タグ、既定: `en`）
- `--supported-locales`: 任意のカンマ区切りサポート言語（BCP 47 タグ、既定: なし。基調言語を含めてはならない）
- `--locale`: レガシー互換エイリアス（`en` 以外なら `base=en`, `supported=[<locale>]`）。`--base-locale` / `--supported-locales` とは併用不可
- 設定: `ai-ddd.config.json` は `locale: { base, supported }` を格納（レガシーな `{ master, user }` は読み込み時に変換）
- `--context-code`: ID 用の短い大文字プレフィックス（既定: `--context` の先頭 3 文字）
- `--tools`: カンマ区切りリスト（既定: `antigravity,claude,hermes,github-copilot`）
- `--global-schema`: `${XDG_DATA_HOME:-~/.local/share}/openspec/schemas/ddd-driven` にも `ddd-driven` を配布

### 課題ロードマップ

合意済みの課題は `docs/issues/ISS-<NNNN>-<TYPE>.md` に 1 課題 1 ファイルで記録します（`<NNNN>` = GitHub Issue 番号のゼロ埋め、`<TYPE>` = `CHORE` / `FEATURE` / `HOTFIX`）。各ファイルは front-matter に `id`, `status`, `category`, `agreed`, `change`, `source`, `title`, `title_ja` を持ちます。`docs/roadmap.md`（英語基調）と `docs/roadmap.ja.md` は生成ビューであり、手編集してはなりません。`done` と `rejected` の課題は省略されます。`docs/issues/` を持たないプロジェクトは `ai-ddd roadmap --check` でスキップされます。運用ルール全体（GitHub Issue と pre-issue、パラメーター形式、採番、同期）は `docs/issue-rules.md` で定義されています。

### 用語集

プラットフォーム固有の用語は [`docs/glossary.md`](docs/glossary.md)（英語基調）と [`docs/glossary.ja.md`](docs/glossary.ja.md)（日本語版）で定義します。Bounded Context のドメイン用語は各コンテキストの `docs/domain/ubiquitous-language.md` に残し、用語集は参照先 UL へリンクしてドメイン定義を重複させません。`ai-ddd glossary --check --target <dir>` は必須 Term ID、日英の用語一致、翻訳鮮度（`ai-ddd-translation` ヘッダ）、相対リンクとアンカーを検証します。`docs/glossary.md` を持たないプロジェクトはスキップされます。

### レビュー前同期

プルリクエストを作成する前に、ベースブランチを同期して生成ロードマップを再生成し、PR スコープを検査します:

```bash
git fetch origin
git merge origin/master   # または PR のベースブランチ
node bin/ai-ddd.js roadmap --write --target .
node bin/ai-ddd.js roadmap --check --target . --base origin/master
node bin/ai-ddd.js pr-scope --target . --base origin/master
```

再生成された `docs/roadmap.md` / `docs/roadmap.ja.md` の差分をコミットしてください。`PR pre-review sync` GitHub Actions ワークフローが同じ検査を最終ゲートとして強制します（ベース取得、`roadmap --check --base`、`review:exception` ラベル＋PR 本文連携の `ai-ddd pr-scope`、再生成差分での失敗、`npm test -- --require-all` および `npm run verify:examples` の実行）。

### PR スコープ・サイズ検査

各 PR が変更してよい OpenSpec 変更は最大 1 件（`openspec/changes/<name>/` または `openspec/changes/archive/<name>/`）とし、ローカルの `git diff --numstat -z` で検査します。

- 2 件以上の変更に触れる PR は、`review:exception` ラベルが付与され、かつ PR 本文の `## Exception Reason`（または `## 例外理由` / `Exception-Reason: ...`）に非プレースホルダーの理由が記載されていない限り `[Multiple Changes]` で失敗します。
- 変更ファイル数が `50` または追加・削除行数の合計が `2000` を超えた場合は `[PR Size Warning]` を出力します。
- ローカルでは `--max-files <n>` / `--max-lines <n>`（非負整数）で閾値を指定でき、`--allow-multiple` と `--pr-body-file <file>` で CI の例外フローを確認できます。

### CI と同じツールチェーンでのローカル検証

ローカルで通った検証が CI で初めて失敗する往復を防ぐため、テスト実行前に前提ツール（`node`、`go`、`python`、`cargo`、`docker`、および Playwright Chromium）を確認してください。

- Playwright Chromium は `npx playwright install --with-deps chromium` で導入するか、既存のブラウザ環境に合わせて `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` / `PLAYWRIGHT_BROWSERS_PATH` を設定します。
- 既定の `npm test` は必須ツールチェーン欠落時に警告表示に留まります。CI と一致させて欠落時に失敗させる場合は `npm test -- --require-all` を実行してください。
- Docker は `--dist docker` を指定した場合、または `ai-ddd.config.json` に `distribution: "docker"`（もしくは `openspec/config.yaml` に `Distribution: docker`）が設定されている場合のみ必須になります。

## 検証コマンド

```bash
# ローカルのツールチェーンとバージョンを確認（必要に応じて --dist docker / --require-all を指定）
node bin/ai-ddd.js doctor

# PR スコープ（1 PR = 1 変更）とサイズ閾値を検証
node bin/ai-ddd.js pr-scope --target . --base origin/master

# CLI・スケルトンテストおよび全リファレンス実装のテストスイートを実行（欠落時は警告）
npm test

# CI と同等: 必須ツールチェーン（Playwright Chromium を含む）の欠落時に失敗
npm test -- --require-all

# 4 言語のリファレンス実装すべてのガバナンスを検証
npm run verify:examples

# プラットフォーム用語集を検証（英語基調＋日本語版）
node bin/ai-ddd.js glossary --check --target .

# ルート OpenSpec 変更を検証
openspec validate strengthen-engineering-governance --strict
```

## ライセンス

このプロジェクトは MIT ライセンスのもとで公開されています。詳細は [LICENSE](LICENSE) を参照してください。
