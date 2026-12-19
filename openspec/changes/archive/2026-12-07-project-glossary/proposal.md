# Proposal

Issue: ISS-0005-CHORE

## Why

USDM、要求／課題／要件・仕様／設計の層、DDD の戦略・戦術用語、ツール・エージェント名といったプロジェクト固有用語が、会話・文書・仕様の随所で使われているにもかかわらず、リポジトリ内に定義がない。そのため、同じ用語確認の往復が繰り返され、AI ごとに解釈がぶれる。また、プラットフォームのメタ用語と Bounded Context 内のドメイン用語（`docs/domain/ubiquitous-language.md`）という 2 層の関係が明示されておらず、どちらに何を載せるかが曖昧になっている。

## What Changes

- `docs/glossary.md`（英語マスター）と `docs/glossary.ja.md`（日本語版）を新設する。
- 用語を 2 層に分けることを明示する。第 1 層はプラットフォームのメタ用語（本リポジトリ固有）、第 2 層は Bounded Context のドメイン用語（`docs/domain/ubiquitous-language.md`）とする。用語集にはドメイン固有名詞を載せず、UL を BC ドメイン用語の唯一の正とする。
- `docs/glossary.md` を節分けし、メタ用語（USDM、要求／課題／要件・仕様／設計の 4 層など）、DDD の戦略・戦術用語、ツール・エージェント名を収録する。最低限 USDM と 4 層用語を含める。
- `ai-ddd glossary --check --target <dir> [--json]` を追加する。英語マスターと日本語版の存在、翻訳ヘッダ（`ai-ddd-translation`）の有無・陳腐化、相対 Markdown リンクの解決、英語版と日本語版の用語識別子の一致を機械検査する。意味の妥当性は人間レビューに委ねる。`docs/glossary.md` を持たないプロジェクトでは検査をスキップする。
- `README.md`、`AGENTS.md`、`CLAUDE.md` から用語集へ参照を追加し、用語確認の一次参照先を明示する。
- `tests/glossary.test.mjs` を追加して `tests/run-all.mjs` に組み込み、`PR pre-review sync` ワークフローに `glossary --check` を追加する。
- `docs/issues/ISS-0005-CHORE.md` を `status: proposed` / `change: project-glossary` に更新し、GitHub Issue 本文で人間が決定済みの未決 1〜3 を決定事項として記録する。`docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。

## Capabilities

### New Capabilities

- `project-glossary`: プラットフォームのメタ用語集と BC ドメイン用語層の 2 層モデル、用語集の収録範囲と節構成、英語マスターと日本語版の対応、参照整合性の機械検査を定義する。

### Modified Capabilities

- `cli-installer`: `ai-ddd glossary --check --target <dir> [--json]` サブコマンドを追加し、用語集を持たないプロジェクトではスキップする挙動を定義する。

## Impact

- **Code**: `src/cli.js`（`glossary` サブコマンドの分岐とヘルプ）、新規 `src/glossary.js`（リンク解決・用語識別子の突合・翻訳ヘッダ検査）、`tests/glossary.test.mjs`、`tests/run-all.mjs`。
- **Docs**: `docs/glossary.md` / `docs/glossary.ja.md`（新規）、`README.md`、`AGENTS.md`、`CLAUDE.md`、`docs/issues/ISS-0005-CHORE.md`、`docs/roadmap.md` / `docs/roadmap.ja.md`（生成物）。
- **CI**: `.github/workflows/pr-check.yml` に `node bin/ai-ddd.js glossary --check --target .` を追加する。
- **GitHub**: Issue #5 の本文を pre-issue に合わせて更新する（外向き変更のため実施前に確認する）。
- **Out of scope**: `examples/*/docs/domain/ubiquitous-language.md` の内容変更、生成プロジェクトへの用語集テンプレート配布、意味の妥当性の LLM 検査。
