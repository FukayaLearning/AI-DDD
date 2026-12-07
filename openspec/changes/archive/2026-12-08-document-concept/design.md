# Design

## Context

- `README.md` は機能・アーキテクチャ・CLI の How を説明するが、設計思想の Why は分散している。
- `skills/ddd-workflow/SKILL.md` はエージェント向けの制約リストであり、評価者向けの説明文書ではない。
- `docs/glossary.md` / `docs/glossary.ja.md` は用語の定義を持ち、`docs/issue-rules.md` は課題運用を定める。concept はこれらを参照し、重複を避ける。
- ルートには `ai-ddd.config.json` がないため、`ai-ddd verify` の翻訳必須チェックは走らない。翻訳の陳腐化は `ai-ddd-translation` ヘッダで記録する。
- GitHub Issue #6 のパラメーター 2・3 は決定済み、1 は推奨 A を採用する。

## Goals / Non-Goals

**Goals:**

- ソフトウェア工学者が AI-DDD の設計判断の理由を 1 か所で理解できるようにする。
- README を入口（How）、concept を Why の文書として役割分担する。
- 英語マスターと日本語版を併置し、翻訳の陳腐化を検出できるようにする。

**Non-Goals:**

- README の機能一覧を再構成する。
- `examples/*` の実装詳細を concept に含める。
- concept の内容を機械的に意味検査する。

## Decisions

### D1: `docs/concept.md` を英語マスター、`docs/concept.ja.md` を日本語版にする

日本語版の先頭行に `ai-ddd-translation: source=concept.md sha256=<64hex> locale=ja` を置き、`ai-ddd i18n stamp` で更新する。

- 理由: 既存の glossary と同じ翻訳方式を使い、マスター編集後の更新漏れを検出できる。
- 代替案: 日本語のみ（英語マスターの方針に反するため不採用）、翻訳ヘッダなし（陳腐化を検出できないため不採用）。

### D2: README=How、concept=Why、README から concept へリンクする

`README.md` の冒頭またはリポジトリ構成に concept へのリンクを追加し、concept は README の機能一覧を繰り返さない。

- 理由: パラメーター1 選択肢A。README は利用者の入口、concept は評価者が手法の妥当性を判断する材料になる。
- 代替案: README に統合（肥大化するため不採用）、独立サイト（リポジトリ外で陳腐化するため不採用）。

### D3: 読者像は評価者（ソフトウェア工学者）を主対象にする

機能の使い方ではなく、設計判断の理由とトレードオフを説明する。用語は `docs/glossary.md` に従い、必要に応じてリンクする。

- 理由: パラメーター2 選択肢A。要求が「ソフトウェア工学者にわかりやすく伝える」ため。
- 代替案: 新規利用者（README と重複するため不採用）、維持メンテナ（AGENTS/skills と重複するため不採用）。

### D4: 6 節構成と examples の扱い

少なくとも次の節を持つ: 主目的、層の整理（要求 > 課題 > 要件・仕様 > 設計）、課題ID とロードマップ、人間レビューの位置、差し戻しの原則、プロトタイプ駆動。`examples/*` は実証として 1 節に留め、各 example の README へリンクする。

- 理由: Issue #6 の期待する姿とパラメーター3 選択肢Aを満たし、本書の焦点を保つ。
- 代替案: 4 言語の実装詳細を含める（肥大化と陳腐化のため不採用）、examples を含めない（実証が伝わらないため不採用）。

### D5: 参照整合性はレビューで確認する

concept の相対リンクは、README・glossary・issue-rules・examples の README など実在するファイルを指す。専用の機械検査は追加せず、[verify] レビューで確認する。

- 理由: concept は 1 ファイルの文書であり、専用 CLI を増やすほどの規模ではない。既存の `glossary --check` は glossary のリンクのみを対象にする。
- 代替案: glossary のリンク検査を全 docs に拡張（別 change の範囲であり、今回のスコープを超えるため不採用）。

### D6: spec は変更しない（`skip_specs: true`）

文書のみの変更で、システムの観測可能な振る舞いは変わらない。`.openspec.yaml` に `skip_specs: true` を設定する。

- 理由: 仕様を捏造せず、文書変更として扱う。
- 代替案: `project-glossary` や新 capability に要件を追加（振る舞いの変更がないため不採用）。

### D7: pre-issue と roadmap を更新する

`ISS-0006-CHORE` を `status: proposed` / `change: document-concept` に更新し、パラメーター 1〜3 の決定値を記録する。roadmap を再生成する。GitHub Issue #6 の本文は、パラメーター改名 change のフォローアップとして確認後に同期する。

- 理由: `docs/issue-rules.md` の pre-issue を正とする原則と roadmap の鮮度を守る。
- 代替案: GitHub 本文を即時更新（外向き変更のため確認が必要）、roadmap を再生成しない（`--check` が失敗するため不採用）。

## Risks / Trade-offs

- [concept の陳腐化] → Why レベルに留め、How は README・SKILL・examples へリンクする。archive 後の PR で人間がレビューする。
- [README/SKILL との重複] → 役割分担を明記し、機能一覧や制約リストを繰り返さない。
- [翻訳の陳腐化] → `ai-ddd i18n stamp` でヘッダを更新し、マスターのハッシュを記録する。
- [リンク切れ] → [verify] レビューで相対リンクの実在を確認する。
- [examples の詳細化] → 1 節に留め、各 example の README へ委譲する。

## Migration Plan

1. `docs/concept.md` を作成する。
2. `docs/concept.ja.md` を作成し、`ai-ddd i18n stamp --target . docs/concept.ja.md` でヘッダを付与する。
3. `README.md` から concept へリンクする。
4. `ISS-0006-CHORE` を `proposed` / `change: document-concept` に更新し、roadmap を再生成する。
5. `openspec validate document-concept --strict`、`roadmap --check`、`npm test` を実行する。
6. ロールバック: 追加した文書と README のリンクを revert し、roadmap を再生成する。コード・データ移行はない。
