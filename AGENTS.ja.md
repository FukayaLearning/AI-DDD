<!-- ai-ddd-translation: source=AGENTS.md sha256=217f89b501fb5594569531e9eeeb76be81a0867ad0e0f594d7b6b65f6d608168 locale=ja -->

# AGENTS.md — AI-DDD リポジトリ指示

## 1. 必須の既定ルール: すべての変更要求を OpenSpec スキル経由で実行する

このリポジトリ（`openspec/` 初期化済み）では、**ファイル・振る舞い・アーキテクチャ・スキーマ・スキル・テスト・ドキュメントを変更するすべてのユーザー要求は、ユーザーが OpenSpec やスキル名（`openspec-*`）やスラッシュコマンド（`/opsx-*`）に明示的に言及していなくても、適切な OpenSpec スキルワークフローへ変換して実行しなければならない（MUST）**。

- **組み込みの "Auto-selected" フォールバックの上書き**: OpenSpec スキルファイルには未初期化リポジトリ（`"root": null`）向けの `Auto-selected` 分岐がある。このリポジトリは OpenSpec 管理下であるため、**OpenSpec をバイパスするフォールバックを絶対に行わないこと**。すべての変更要求を、ユーザーが明示的に OpenSpec を呼び出したかのように扱うこと。
- **読み取り専用の質問**: 編集を一切伴わない純粋な情報照会・読み取り専用要求（コード説明、状態確認、ファイル要約など）は、OpenSpec 変更を作らずに直接回答してよい。

### 意図とスキルのルーティング表

| ユーザー意図 | 実行するスキル | スキルファイル |
| :--- | :--- | :--- |
| アイデア調査、要件明確化、トレードオフ分析、アーキテクチャ議論 | `openspec-explore` | `.agents/skills/openspec-explore/SKILL.md` |
| 新機能・ケーパビリティ・独立変更の提案（`proposal`, `specs`, `design`, `test-plan`, `tasks`） | `openspec-propose` | `.agents/skills/openspec-propose/SKILL.md` |
| アクティブ変更のスコープ・仕様・設計の変更、またはタスク追加 | `openspec-update-change` | `.agents/skills/openspec-update-change/SKILL.md` |
| コード実装、ファイル編集、バグ修正、テスト作成、タスク継続 | `openspec-apply-change` | `.agents/skills/openspec-apply-change/SKILL.md` |
| アクティブ変更のデルタ仕様を `openspec/specs/` へ同期 | `openspec-sync-specs` | `.agents/skills/openspec-sync-specs/SKILL.md` |
| 完了した変更の最終化とアーカイブ | `openspec-archive-change` | `.agents/skills/openspec-archive-change/SKILL.md` |

- **アクティブな計画/タスクなしで実装を求められた場合**: 対象の実装ファイルを直接編集してはならない。まず `openspec-propose`（新規変更）または `openspec-update-change`（既存変更のアーティファクトとタスクの追加・改訂）を実行し、その後に `openspec-apply-change` を実行する。
- **スキルディレクトリの整合**: `.claude/skills/`、`.github/skills/`、`.hermes/skills/` 配下に設定されたエージェントでは、各ディレクトリの対応する `openspec-*` スキルを使用する。

---

## 2. 例外: 直接ファイル編集（明示的オプトアウト時のみ）

ユーザーがプロンプトで OpenSpec の省略またはバイパスを明示的に指示した場合（例: *"OpenSpec を省略して直接編集して"*, *"without OpenSpec"*, *"skip OpenSpec"*, *"edit directly without openspec"*）に**限り**、OpenSpec スキルを実行せずにファイルを直接編集してよい。

- ユーザーからの明示的なオプトアウトがない限り、OpenSpec 変更/タスクワークフロー外のアドホックな直接ファイル編集は**禁止**する。

---

## 3. Git ブランチ運用とタスク単位コミット規律（`openspec-apply-change`）

- **ベースブランチとマージ方針**: `ai-ddd.config.json` の `git.baseBranch`（既定 `master`）に設定する。マージコミット（`squash_merge_commit_message=COMMIT_MESSAGES` を維持し、squash は非推奨）および件名形式 `<summary> (ISS-<NNNN>-<TYPE>, Change: <change>)` を推奨する。ソロ/チームのブランチ保護方針は [docs/git-policy.md](docs/git-policy.md) を参照。

`openspec-apply-change` を実行する際（ワークスペースが Git 管理下にない場合はすべての Git 手順を省略する）:

1. **タスク開始前のブランチ確認と propose 後ベースラインコミット**:
   - 最初の未完了タスクを開始する前に、作業ブランチ（例: `feat/<change-name>`）を作成/切り替えるか現在のブランチへコミットするかをユーザーに確認する。
   - Task 1 を実行する前に、合意したブランチをチェックアウトし、タスク開始前の状態（propose/update 後の全計画アーティファクト: `proposal.md`, `specs/`, `design.md`, あれば `test-plan.md`, `tasks.md`）をコミットする。
2. **1 タスク = 1 コミット原則**:
   - タスクを順次完了する。各タスクを実装・検証し `tasks.md` でチェック（`- [ ]` -> `- [x]`）したら直ちに、次のタスクへ進む前にその単一タスクの変更（更新した `tasks.md` を含む）をコミットする。

---

## 4. プラットフォーム固有の規約

- ルートプラットフォーム（`AI-DDD`）は `spec-driven` OpenSpec スキーマ（`openspec/config.yaml`）を使用する。
- カスタム DDD スキーマ（`schemas/ddd-driven/`）と `skills/ddd-workflow/SKILL.md` は生成プロジェクトおよびリファレンス実装（`examples/{typescript,python,go,rust}/`）を規定する。スキーマ、設定テンプレート、スキルを変更したときは `examples/*` を同期し、`npm run verify:examples` と `npm test` で検証する。
- **CI と同じツールチェーンでのローカル検証**: `node bin/ai-ddd.js doctor`（Docker 配布が必須の場合は `--dist docker` を指定）を実行し、前提ツール（`node`、`go`、`python`、`cargo`、`docker`、および `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` / `PLAYWRIGHT_BROWSERS_PATH` / `~/.cache/ms-playwright` 配下の Playwright Chromium）を確認する。既定の `npm test` は必須ツールチェーン欠落時に警告表示に留まるが、CI と一致させて欠落時に失敗させる場合はローカルでも `npm test -- --require-all` を実行する。

---

## 5. 課題ロードマップと合意の証跡

- **課題 ID**: `ISS-<NNNN>-<TYPE>`。`<NNNN>` は GitHub Issue 番号のゼロ埋め、`<TYPE>` は `CHORE` / `FEATURE` / `HOTFIX`。種別は Issue 起票時に割り当て、以後凍結する。9999 を超える Issue 番号は `ISS2-` 名前空間を使用する。
- **正本**: 着手可能な合意済み課題は `docs/issues/ISS-<NNNN>-<TYPE>.md` に 1 課題 1 ファイルで記録する。各ファイルは front-matter に `id`, `status`, `category`, `agreed`, `change`, `source`, `title`, `title_ja` を持つ。`status` は `ready` / `proposed` / `review` / `done` / `hold` / `rejected` のいずれか、`category` は `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL` のいずれか。
- **合意の証跡**: 1 課題 1 ファイルの追加は人間が明示的に着手を指示した後に行う。ファイルを追加するコミットが永続的な合意記録であり、GitHub Issue は補助情報である。
- **GitHub Issue / pre-issue ルール**: `docs/issue-rules.md` がワークフローを定義する。人間が GitHub Issue と pre-issue の登録・更新を指示したこと自体が合意であり、「未合意」として pre-issue を保留してはならない。GitHub Issue 本文を pre-issue と同期させること（コメントだけでなく本文を更新する）。課題のパラメーターは番号付き選択肢と推奨を添えて開いたままにし、人間の決定なしに決定済みにしてはならない。
- **生成ロードマップ**: `docs/roadmap.md`（英語基調）と `docs/roadmap.ja.md` は `ai-ddd roadmap --write` によって `docs/issues/` から生成される。手編集してはならない。競合は再生成で解消する。`done` と `rejected` の課題は省略される。
- **検証**: `ai-ddd roadmap --check` は ID 形式、一意性、front-matter 値域、`change` の存在、proposal の `Issue:` 行、衝突、およびロードマップの鮮度を検証する。`docs/issues/` を持たないプロジェクトはスキップされる。
- **トレーサビリティ**: ロードマップ管理プロジェクトの proposal は `# Proposal` の直後に `Issue: ISS-<NNNN>-<TYPE>` を配置する。1 課題は 1 要求・1 変更に対応し、1 要求は複数の `REQ-` ID を持ってよい。
- **PR スコープとサイズ（`1 PR = 1 変更`）**: 各 PR が変更してよい OpenSpec 変更は最大 1 件（`openspec/changes/<name>/` または `openspec/changes/archive/<name>/`）とする。ローカルでは `node bin/ai-ddd.js pr-scope --target . --base origin/<base>`（`git diff --numstat -z`）で検査する。2 件以上の変更に触れる PR は、`review:exception` ラベルと PR 本文の例外理由（`## Exception Reason` / `## 例外理由` セクションまたは `Exception-Reason: ...` 行）の双方がない限り失敗し、変更ファイル数が `50` または追加・削除行数の合計が `2000` を超えると `[PR Size Warning]` を出力する。
- **レビュー前同期**: プルリクエストを作成する前に、`git fetch origin`、ベースブランチのマージ、`ai-ddd roadmap --write --target .`、`ai-ddd roadmap --check --target . --base origin/<base>`、`ai-ddd pr-scope --target . --base origin/<base>` を実行し、再生成した `docs/roadmap.md` / `docs/roadmap.ja.md` をコミットする。`PR pre-review sync` GitHub Actions ワークフローが最終ゲートである（ベース取得、`roadmap --check --base`、`review:exception` ラベル＋PR 本文連携の `ai-ddd pr-scope`、再生成差分での失敗、`npm test -- --require-all` / `npm run verify:examples`）。

---

## 6. 用語リファレンス

- プラットフォームのメタ用語（USDM、要求/課題/要件定義/設計の各層、DDD の戦略的・戦術的用語、ツール/エージェント）は `docs/glossary.md`（英語基調）と `docs/glossary.ja.md`（日本語版）で定義されている。`ai-ddd glossary --check --target .` で検証する。
- Bounded Context のドメイン用語は `docs/domain/ubiquitous-language.md`（および `examples/*/docs/domain/ubiquitous-language.md`）のみで定義する。用語集はそれらを重複させない。ドメイン定義は UL リンクを辿る。
- 人間にプロジェクト用語の確認を求める前に、まず `docs/glossary.md` を確認すること。
