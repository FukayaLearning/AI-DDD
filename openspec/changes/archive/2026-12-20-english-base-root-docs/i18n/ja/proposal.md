<!-- ai-ddd-translation: source=../../proposal.md sha256=cc0391db038e744b4ca067adcd4fa6d21b9e701c09705acc2aa5b90240b7dfb8 locale=ja -->

# 提案 (Proposal)

Issue: ISS-0011-CHORE

## 背景 (Why)

`docs/concept.md`・`docs/glossary.md`・`docs/roadmap.md` はすでに英語基調文書（`<name>.md`）＋日本語派生（`<name>.ja.md`）となっているが、AI-DDD ルートリポジトリ内の他の主要文書は言語方針が不統一であった。

- ルートの `openspec/specs/*/spec.md`（11 仕様）のうち 10 仕様が日本語・英語混在（英語のみは `change-evidence` のみ）で、`.ja.md` 派生が存在しなかった。
- `docs/issue-rules.md` と既存 21 件の `docs/issues/ISS-*.md` は英語ファイル名の中に日本語本文が入っていた。また `src/roadmap.js` の `loadIssueFiles` が `docs/issues/*.md` をすべて読み込むため、`ISS-*.ja.md` を置くと `ai-ddd roadmap --check` が失敗していた。
- ルート入口文書（`README.md`, `AGENTS.md`, `CLAUDE.md`）に `.ja.md` 派生がなかった。
- `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/glossary.ja.md`, `openspec/specs/issue-roadmap/spec.md`, `openspec/specs/project-glossary/spec.md` や複数の課題ファイルに旧表記（`English master` / `英語マスター`）が残っていた。
- ルートリポジトリに `ai-ddd.config.json` がなく、`ai-ddd verify` で翻訳の欠落・陳腐化を機械検査できなかった。

`ISS-0013-CHORE`（`base-and-supported-locales`）で導入された `base` (`en`) + `supported` (`["ja"]`) の規約をルートリポジトリ自身にも適用することで、ドッグフーディングと機械検査を実現する。

## 決定したパラメーター（ISS-0011-CHORE より）

1. **ルート文書の対象範囲（選択肢B）**: `openspec/specs/**`、`docs/issue-rules.md`、`docs/issues/ISS-*.md`、`README.md`、`AGENTS.md`、`CLAUDE.md` を英語基調＋刻印済み `.ja.md` 派生の対象に含める。
2. **既存 `docs/issues/ISS-*.md` の移行方式（選択肢B）**: 既存 21 ファイルを一括で英語基調化し、front-matter を持たない刻印済み `ISS-*.ja.md` 派生を追加する。
3. **翻訳再現性の方策（選択肢A）**: `docs/glossary.md` / `docs/glossary.ja.md` を基準訳語集とし、機械検査＋人間レビューで用語整合を担保する。
4. **ルートセルフ検査方式（選択肢A）**: ルートに `locale: { base: "en", supported: ["ja"] }` の `ai-ddd.config.json` を持ち、docs/i18n/roadmap/glossary 限定のセルフ検査プロファイルを `ai-ddd verify` に設ける。

## 変更内容 (What Changes)

- **派生課題ファイルの除外（`src/roadmap.js`）**: `loadIssueFiles` が派生ロケールファイル（例: `ISS-0011-CHORE.ja.md`）をスキップするよう更新。
- **ルートセルフ検査プロファイル（`src/verifier.js`, `src/i18n.js`, `src/glossary.js`, `ai-ddd.config.json`）**:
  - `src/config.js` / `src/verifier.js` に任意の `verification.profile: "docs"` を追加。
  - `verifyTranslations` を拡張し、ルート文書・`docs/issue-rules.md`・`docs/concept.md`・`docs/glossary.md`・`docs/issues/ISS-*.md`・`openspec/specs/*/spec.md` を検査対象（生成物の `docs/roadmap*.md` は除外）。
  - `src/glossary.js` にアクティブ文書内の旧表記（`英語マスター` / `English master`）検出を追加。
- **ルートリポジトリ文書の英語基調化＋刻印済み `.ja.md` 追加**:
  - `openspec/specs/*/spec.md` 全 11 仕様を英語基調化し、`spec.ja.md` を作成・刻印。
  - `docs/issue-rules.md` を英語基調化し、`docs/issue-rules.ja.md` を作成・刻印。
  - 既存 21 件の `docs/issues/ISS-*.md` を一括で英語基調化し、front-matter なしの `ISS-*.ja.md` を作成・刻印。
  - `README.ja.md`・`AGENTS.ja.md`・`CLAUDE.ja.md` を作成・刻印。
  - アクティブ文書内の旧表記を `English base` / `英語基調` へ置換。
- **課題管理と CI**:
  - `docs/issues/ISS-0011-CHORE.md` を更新し、`docs/roadmap{,.ja}.md` を再生成。
  - `.github/workflows/pr-check.yml` に `node bin/ai-ddd.js verify --target .` を追加。

## 対象ケーパビリティ

### 変更ケーパビリティ
- `localization`
- `issue-roadmap`
- `project-glossary`

## 影響範囲

- CLI・コアモジュール: `src/config.js`, `src/roadmap.js`, `src/i18n.js`, `src/glossary.js`, `src/verifier.js`
- ルート設定・CI: `ai-ddd.config.json`, `.github/workflows/pr-check.yml`
- ルート文書・派生ファイル: `README.ja.md`, `AGENTS.md`, `AGENTS.ja.md`, `CLAUDE.md`, `CLAUDE.ja.md`, `docs/issue-rules{,.ja}.md`, `docs/glossary.ja.md`, `docs/issues/ISS-*{,.ja}.md`（各 21）, `openspec/specs/*/spec{,.ja}.md`（各 11）
- テスト: `tests/roadmap.test.mjs`, `tests/glossary.test.mjs`, `tests/governance.test.mjs`
- スコープ外: `examples/*` のコード変更、`schemas/ddd-driven/` のバージョン更新、`ai-ddd-translation` ヘッダ構文変更、`openspec/changes/archive/` の翻訳
