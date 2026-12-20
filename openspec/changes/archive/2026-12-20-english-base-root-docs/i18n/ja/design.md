<!-- ai-ddd-translation: source=../../design.md sha256=cb45f2e5328b0df37d40c6778685154031698182f9de9b41a1af38dc9b923219 locale=ja -->

# 設計 (Design)

## 背景

`ISS-0013-CHORE`（`base-and-supported-locales`, PR #32）により `ai-ddd.config.json` の `locale: { base, supported }`、`Intl.getCanonicalLocales` による BCP 47 検証、`verifyTranslations`、`ai-ddd i18n stamp` が導入された。AI-DDD ルートリポジトリにはまだ `ai-ddd.config.json` がなく、`ai-ddd verify` は 4 層 DDD レイアウトを前提としていた。また `src/roadmap.js` の `loadIssueFiles` が `docs/issues/*.md` をすべて読むため、`ISS-*.ja.md` の併置で失敗していた。

## ゴール / 非ゴール

**ゴール:**
- ルート文書を英語基調 (`en`) + 刻印済み日本語派生 (`ja`) へ統一する。
- 専用スクリプトを二重管理せず、`ai-ddd verify` の `verification.profile: "docs"` で検証する。
- `ISS-*.ja.md` を `docs/issues/` に併置しても `ai-ddd roadmap --check` が壊れないようにする。
- 用語集と旧表記検出で用語整合を担保する。

**非ゴール:**
- `openspec/changes/archive/` の翻訳。
- `ai-ddd-translation` コメントヘッダ構文の変更。
- CLI 自身の `src/` の 4 層 DDD 化。
- `examples/*` および `schemas/ddd-driven/` の変更。

## 設計判断

### 1. `ai-ddd.config.json` の docs 専用検証プロファイル
`verification.profile: "docs"` と任意の `verification.docs` 配列をサポートし、4 層コード検査をスキップして設定・翻訳鮮度・用語集・ロードマップのみを検証する。既定値 `"ddd"` の挙動は不変。

### 2. `src/roadmap.js` での派生課題ファイル除外
`ISSUE_LOCALE_SIBLING_RE` に一致する派生ファイル（例: `ISS-0011-CHORE.ja.md`）を `loadIssueFiles` でスキップし、基調課題ファイルのみを検証する。派生側のヘッダ・鮮度は `verifyTranslations` が検査する。

### 3. `ISS-*.ja.md` の構成
- 基調ファイル (`ISS-*.md`): YAML front-matter + 英語本文。
- 派生ファイル (`ISS-*.ja.md`): 1 行目に `ai-ddd-translation` ヘッダ + 日本語本文（YAML front-matter なし）。

### 4. 用語整合・旧表記チェック
`src/glossary.js` でアクティブ文書（コードブロック・インラインコードを除く）内の `英語マスター` / `English master` を検出して失敗させる。

### 5. `AGENTS.md` / `CLAUDE.md` の整合
パラメーター 1（選択肢B）に従い、両ファイルとも英語基調＋刻印済み `.ja.md` 派生を維持する。

## リスク・トレードオフ

- 21 件の課題ファイル一括変換による大きな差分（パラメーター 2 選択肢B の明示的選択）。タスク単位コミットでレビュー可能性を確保する。
- RFC 2119 キーワード、各種 ID、日付、URL、チェックボックス、コードスパンは原文そのまま保持する。
- `ISS-0011-CHORE.md` の更新時は `.ja.md` を再スタンプする。
