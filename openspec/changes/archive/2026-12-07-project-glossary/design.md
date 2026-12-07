# Design

## Context

- ルートは `spec-driven` スキーマを使い、`openspec/specs/` にプラットフォームの仕様を持つ。ルートには `ai-ddd.config.json` がないため、`ai-ddd verify` の翻訳必須チェックは走らない（[src/verifier.js](../../../src/verifier.js)）。
- `ai-ddd` はゼロ依存の Node.js CLI。既存のサブコマンドは `init` / `verify` / `trace` / `roadmap` / `evidence` / `i18n` / `install-schema`（[src/cli.js](../../../src/cli.js)）。`roadmap` は `docs/issues/` を対象にし、`trace` は生成プロジェクトの `REQ-` / `SCN-` ID を前提にする。
- 翻訳の陳腐化検出は `ai-ddd-translation` ヘッダ（`source` / `sha256` / `locale`）で行う既存機構がある（[src/i18n.js](../../../src/i18n.js)）。`ai-ddd i18n stamp` で兄弟翻訳にヘッダを付与できる。
- 用語集の内容は人間が執筆する。生成物ではないため `--write` は持たない。
- GitHub Issue #5 の本文で、未決 1〜3 は人間により決定済み（収録範囲 C、ドメイン語を載せない A、参照整合性のみ機械検査 B）。

## Goals / Non-Goals

**Goals:**

- メタ用語（USDM・4 層語・DDD 戦略／戦術用語・ツール名）を `docs/glossary.md` から一箇所で確認できるようにする。
- 用語集と BC ドメイン UL の 2 層境界を固定し、ドメイン語の二重管理を避ける。
- 英語マスターと日本語版の用語ID・リンク・翻訳鮮度を機械検査し、意味の妥当性だけを人間レビューに残す。
- 検査を決定的にし、ネットワークや LLM に依存させない。

**Non-Goals:**

- 生成プロジェクトへの用語集テンプレート配布。
- `examples/*/docs/domain/ubiquitous-language.md` の内容変更。
- 用語定義の意味的な妥当性や UL との重複の機械判定。
- 外部 URL の到達確認。

## Decisions

### D1: `ai-ddd glossary --check` を独立したサブコマンドにする

`roadmap --check` への同居や `verify` への追加ではなく、新しい `glossary` サブコマンドを設ける。

- 理由: `roadmap` は課題ファイルと roadmap の整合、`verify` は生成プロジェクトの構造・i18n・トレーサビリティを対象にする。用語集はプラットフォームのドキュメント参照整合性という別の関心事であり、同居させると検査の責務と失敗理由が混ざる。独立コマンドなら `--json` とスキップ挙動を一貫して提供できる。
- 代替案: `roadmap --check` に追加（課題と用語集の失敗が混ざるため不採用）、`verify` に追加（`ai-ddd.config.json` を前提とする重い検査に、任意の用語集検査を混ぜるため不採用）、`npm test` 内のスクリプトのみ（CLI 利用者と CI が同じ検査を再実行できないため不採用）。

### D2: 用語は `Term ID` 列を持つ表で表現する

各節の用語表はヘッダ第 1 列を `Term ID` とし、各行の第 1 列に英語の安定した用語ID（`USDM`、`Request`、`Aggregate` など）を置く。日本語版も同じ `Term ID` を使い、日本語名と定義を別列に持つ。

- 理由: 日本語見出しのアンカーは翻訳ごとに変わるため、見出しベースの突合は不安定。英語の用語ID を機械可読なキーにすれば、英語版と日本語版の集合比較が決定的に行える。UL の表（`Term (English Identifier)`）と同じ発想で、用語の英語識別子を安定キーにする。
- 代替案: 見出しアンカーで突合（日本語版でアンカーが変わり誤検出するため不採用）、自由文のみ（機械検査できないため不採用）、連番 ID（`GL-001`）の付与（人間が採番・維持するコストが増えるため不採用）。

### D3: 必須用語ID を CLI 側で検査する

`src/glossary.js` に必須用語ID（`USDM`、`Request`、`Issue`、`Requirement Specification`、`Design`）の定数を持ち、英語版にすべて存在することを検査する。

- 理由: 課題の「最低限 USDM と 4 層用語を収録する」を機械で落とせる。用語の追加・改名は定数と文書の同時更新になり、意図しない削除を検出できる。
- 代替案: 英語版と日本語版の集合一致のみ検査（必須用語の欠落を検出できないため不採用）、文書レビューのみ（再現性がないため不採用）。
- 補足: `Request`（要求）と OpenSpec の `Requirement`（要件）は別概念として扱い、用語集で対応を明記する。

### D4: リンク検査は相対パスと見出しアンカーのみ、外部 URL は対象外

英語版・日本語版の Markdown リンクのうち相対パスを解決し、ファイルの存在と `#anchor` の見出しアンカーを検査する。`https://` などの外部 URL は取得しない。

- 理由: 参照整合性をネットワーク非依存・決定的に検査できる。外部 URL の取得は CI の安定性と再現性を損なう。
- 代替案: 外部 URL も取得（非決定的でネットワーク障害に依存するため不採用）、ファイル存在のみ（アンカーの陳腐化を見逃すため不採用）。

### D5: 日本語版は既存の翻訳ヘッダ機構を再利用する

`docs/glossary.ja.md` の先頭行に `ai-ddd-translation: source=glossary.md sha256=<64hex> locale=ja` を置き、`ai-ddd i18n stamp` で更新する。`glossary --check` はヘッダの有無・`source` の解決・`sha256` の一致・`locale` を検査する。

- 理由: 既存の翻訳陳腐化検出と同じ形式を使い、学習コストと実装の重複を抑える。マスター編集後に日本語版を更新し忘れる事故を機械で落とせる。
- 代替案: ヘッダなしの手動翻訳（陳腐化を検出できないため不採用）、用語集を生成物にする（定義は人間の文章であり生成に向かないため不採用）。

### D6: 用語集を持たないプロジェクトではスキップする

`docs/glossary.md` が存在しないターゲットでは `glossary --check` を終了コード 0 でスキップする。

- 理由: 生成プロジェクトは用語集を持たない。`roadmap --check` と同じく、任意のドキュメントを持つプロジェクトだけを検査対象にする。
- 代替案: 用語集を必須にする（生成プロジェクトを壊すため不採用）。

### D7: 節構成と 2 層の明示

`docs/glossary.md` は「Platform Meta Terms」「DDD Strategic Terms」「DDD Tactical Terms」「Tools and Agents」の節を持ち、冒頭で 2 層モデル（メタ用語層と BC ドメイン用語層）と UL への参照を明示する。ドメイン固有名詞は載せない。UL は `docs/domain/ubiquitous-language.md`（生成プロジェクト）と `examples/*/docs/domain/ubiquitous-language.md`（リファレンス）を指す。

- 理由: 用語の所在を節で分け、利用者がメタ用語とドメイン用語を混同しないようにする。UL へのリンクは参照整合性検査の対象になる。
- 代替案: 全カテゴリを 1 つの表にまとめる（境界が曖昧になるため不採用）、ドメイン語も用語集に載せる（二重管理になるため不採用）。

### D8: 発見可能性を README・AGENTS.md・CLAUDE.md に追加する

`README.md` のリポジトリ構成または新設の節から `docs/glossary.md` を参照し、`AGENTS.md` / `CLAUDE.md` に「用語確認はまず `docs/glossary.md` を参照する」旨を追記する。

- 理由: 用語確認の往復を減らす主な利用者は AI エージェントであり、エージェント指示から一次参照先へ辿れる必要がある。
- 代替案: README のみ（エージェントが読む保証がないため不採用）。

### D9: 課題記録と GitHub Issue の同期

`docs/issues/ISS-0005-CHORE.md` を `status: proposed` / `change: project-glossary` に更新し、GitHub Issue 本文で人間が決定済みの未決 1〜3 を `## 決定事項` に `[x]` で記録する。`docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。GitHub Issue 本文の更新は外向き変更のため、実施前に人間へ確認する。

- 理由: `docs/issue-rules.md` は pre-issue を合意の一次証跡とし、GitHub Issue 本文を同じ内容に保つことを求める。決定は人間が GitHub 上で行っているため、AI が新たな決定を作るのではなく記録する。
- 代替案: pre-issue を `ready` のまま放置（`proposed` 以降の `change` 必須規則と整合しないため不採用）、GitHub Issue をコメントだけで済ませる（規則で禁止されているため不採用）。

## Risks / Trade-offs

- [用語ID の表記ゆれ] → 英語版と日本語版の集合一致を検査し、片側だけの追加・改名を失敗させる。
- [アンカースラッグの差異] → GitHub 互換のスラッグ（小文字化・空白を `-`・句読点除去）で解決し、設計に明記する。曖昧な場合はアンカーを付けずファイル存在のみ検査する運用にする。
- [翻訳の陳腐化] → `ai-ddd i18n stamp` を更新手順に含め、`glossary --check` がハッシュ不一致を落とす。
- [意味の陳腐化・UL との重複] → 機械検査の対象外とし、archive 後の PR で人間がレビューする。
- [必須用語の固定] → 用語体系の変更時に定数と文書を同時更新する。変更は OpenSpec の変更として扱う。
- [GitHub Issue 本文の外向き更新] → 実施前に人間へ確認し、pre-issue と同一内容にする。

## Migration Plan

1. `docs/glossary.md` を作成し、`docs/glossary.ja.md` を作成して `ai-ddd i18n stamp --target . docs/glossary.ja.md` でヘッダを付与する。
2. `src/glossary.js` と `src/cli.js` の `glossary` サブコマンドを実装する。
3. `tests/glossary.test.mjs` を追加して `tests/run-all.mjs` に組み込み、`.github/workflows/pr-check.yml` に `glossary --check` を追加する。
4. `README.md` / `AGENTS.md` / `CLAUDE.md` に参照を追加する。
5. `docs/issues/ISS-0005-CHORE.md` を `proposed` / `change: project-glossary` に更新し、決定事項を記録して roadmap を再生成する。GitHub Issue 本文は確認後に同期する。
6. ロールバック: 追加した文書・コード・テストを revert する。外部依存やデータ移行はない。
