<!-- ai-ddd-translation: source=../../design.md sha256=9d905be3b97bdb844d20bc77cc2c305c3bbff9faf2088d044761ae99bcd84a21 locale=ja -->

# Design

## Context

動機および `ISS-0056-FEATURE` の確定パラメーターは [proposal.md](../../proposal.md) を参照。
現状:
- `src/installer.js` は `skills/ddd-workflow/SKILL.md` のみを `.{agents,claude,github,hermes}/skills/ddd-workflow/SKILL.md` へ配布している。
- `scripts/check-drift.mjs` は `examples/{typescript,python,go,rust}/` のドリフトを `schemas/ddd-driven/` と `ddd-workflow/SKILL.md` についてのみ検査している。
- `src/cli.js` は外部依存ゼロの純粋な Node.js 組み込みモジュールのみでコマンドをディスパッチしている。
- `docs/glossary.md` と `docs/glossary.ja.md` がプラットフォームメタ語彙を定義しており、`ai-ddd glossary --check` で検査される。

## Goals / Non-Goals

**Goals:**
- 残りの Loop Engineering EPIC Issue を HOTL モードで実行できるよう、対応する全4 AI ツールディレクトリですぐに使える `loop-hotl` および `loop-hootl` スキルを提供する。
- `docs/loops/<run-id>/state.json` および `docs/loops/<run-id>/report.md` をバックエンドとする、最小構成・依存ゼロ・決定的な `ai-ddd loop` CLI（`init`、`checkpoint`、`report`、`check`）を提供する。
- `scripts/check-drift.mjs` を通じて 4 つのリファレンス example を常に同期状態に保つ。
- 7つの新プラットフォーム用語を `docs/glossary.md` と `docs/glossary.ja.md` に登録する。

**Non-Goals:**
- ブランチ保護ルール、バッチ `pr-scope` 例外、`post-merge-close` の複数 change 対応、GitFlow 時の `openspec sync` タイミング（`ISS-0057-FEATURE` へ委譲）。
- `evidence --check` や `openspec validate --strict` などのレビュー前 CI 完全性ゲート（`ISS-0019-FEATURE` へ委譲）。
- 外部仕様の暫定設定規約および `presentation/i18n/` との境界ルール（`ISS-0058-FEATURE` へ委譲）。
- 自律的なレビュアー/修正/マージのオーケストレーションループ、予算上限、キルスイッチ、revert 自動化（`ISS-0059-FEATURE` へ委譲）。
- AI 起票 Sub-Issue の来歴、`roadmap --check` スキーマ拡張、重複排除/起票上限ルール（`ISS-0060-FEATURE` へ委譲）。

## Decisions

### 1. ループ状態とレポートの格納レイアウト
各ループ実行を `docs/loops/<run-id>/` 配下に格納する:
- `state.json`: 機械可読な正（Single Source of Truth）。主なフィールド:
  - `schemaVersion`: `1`
  - `runId`: kebab-case 識別子（例: `epic-loop-engineering`）
  - `mode`: `"HITL" | "HOTL" | "HOOTL"`
  - `reviewUnit`: 文字列（例: `epic/loop-engineering`、`release/v0.2.0`、`issue-56`）
  - `branch`: 作業ブランチ名
  - `baseBranch`: 対象ベースブランチ名（既定 `"master"`）
  - `status`: `"active" | "review" | "completed" | "paused" | "escalated"`
  - `createdAt`, `updatedAt`: ISO 8601 タイムスタンプ
  - `changes`: `{ name, issueId, status, specDiffSummary, behaviorSummary, evidencePath }` の配列
  - `provisionalTodos`: `{ id, summary, configKey, trigger }` の配列
  - `risks`: `{ id, severity, summary, mitigation }` の配列
  - `issueFlow`: `{ created, active, completed, blocked, exceptions }`
  - `checkpoints`: `{ timestamp, change, status, note }` の配列
- `report.md`: PR メタデータラベル（`Mode: ...`、`Review-Unit: ...`）と `docs/reviews/`（`ISS-0018` / `ISS-0008`）に整合したセクションを持つ決定的に生成された Markdown レポート。

**Rationale:** `state.json` と `report.md` を `docs/loops/<run-id>/` 配下の Git 追跡ファイルに置くことで、外部 DB/API 依存を避け、Claude Code / Antigravity / Hermes Agent / GitHub Copilot の会話・コンテキストのリセットをまたいで再開でき、PR マージ後も監査可能に保てる。

**Alternatives considered:**
- 会話履歴にのみループ状態を保持する案: 複数 change のループがセッションをまたいで文脈を失うため却下。
- GitHub Issue のコメント/ラベルにのみ保持する案: 外部の可変状態に依存し AI-DDD の再現性方針に反するため却下。

### 2. CLI インターフェース（`src/loop.js` + `src/cli.js`）
純粋でテスト可能な関数をエクスポートする `src/loop.js` を追加する:
- `initLoopRun({ targetDir, runId, mode, reviewUnit, branch, baseBranch, now })`
- `recordCheckpoint({ targetDir, runId, change, issueId, status, note, specDiffSummary, behaviorSummary, evidencePath, todo, risk, now })`
- `generateLoopReport({ targetDir, runId, write })`
- `formatPrSummary({ state })`
- `checkLoopRuns({ targetDir })`

`--json` 対応を含めて `src/cli.js` に `ai-ddd loop <init|checkpoint|report|check>` を配線する。`docs/loops/` ディレクトリが存在しない場合、`ai-ddd loop check` はスキップサマリー付きで終了コード 0 を返す（`roadmap --check` と同じ振る舞い）。

### 3. 専用スキル（`loop-hotl` & `loop-hootl`）
- `skills/loop-hotl/SKILL.md`:
  1. 最初の人間との目標・パラメーターのすり合わせ（対象 Issue、ブランチ戦略、レビュー境界の確認）。
  2. `ai-ddd loop init --mode HOTL` によるループ状態の初期化。
  3. 各 Issue を順次 OpenSpec（`propose` -> `apply` -> 検証 -> `sync` -> `ai-ddd loop checkpoint`）で処理。
  4. `ai-ddd loop report` でバッチレビューレポートを生成し、人間の承認境界で停止。
- `skills/loop-hootl/SKILL.md`:
  1. 人間と調整済みの親目標と自律ガードレールの確認。
  2. `ai-ddd loop init --mode HOOTL` によるループ状態の初期化。
  3. 決定的検査・チェックポイント・Issue フロー追跡を伴って委任タスクを処理。
  4. 監視レポート（`ai-ddd loop report`）を出力し、ブロッキング条件（不可逆なデータ変更、セキュリティ/法務上の制約、仕様衝突、反復失敗）の場合のみエスカレーション。

両スキルは既存 OpenSpec スキルと併置され、決定的な状態管理には `ai-ddd loop` を参照する。

### 4. マルチエージェント配布とドリフト防止
`src/installer.js` と `scripts/check-drift.mjs` を単一の `ddd-workflow` から以下へ一般化する:
```js
export const PLATFORM_SKILLS = ["ddd-workflow", "loop-hotl", "loop-hootl"];
```
3つすべてのスキルをルートリポジトリ、`examples/{typescript,python,go,rust}/`、および `ai-ddd init` で初期化された新規プロジェクトの `.{agents,claude,github,hermes}/skills/<skill>/SKILL.md` へ配布する。

### 5. 用語集への追加
`docs/glossary.md` と `docs/glossary.ja.md` のプラットフォームメタ用語表に以下の7用語を追加する:
- `Loop Engineering`
- `HITL`
- `HOTL`
- `HOOTL`
- `Execution Profile`
- `Batch Branch`
- `Provisional Specification`

追加後に `ai-ddd i18n stamp` で `docs/glossary.ja.md` を再スタンプする。

## Risks / Trade-offs

- **[4 ツールディレクトリ × 5 リポジトリでのスキルファイル重複]** → `scripts/check-drift.mjs` により `skills/<name>/SKILL.md` とのバイト単位一致（CRLF 正規化付き）を強制する。
- **[未マージの active change `polish-glossary-usdm-labels` との衝突]** → `ISS-0055` とのコンフリクトを避けるため、表現対応表や `USDM` 行には触れず、プラットフォームメタ用語表への7行追記のみを行う。
- **[既存 `tests/cli.test.mjs` の前提]** → Task 2.1 で既存インストーラーのアサーションを確認し、インストール済みスキル名を明示列挙している場合のみ更新する。
