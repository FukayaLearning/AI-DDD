# Design

## Context

動機については [proposal.md](proposal.md) の Why を参照。

現在の用語集は `docs/glossary.md` を英語マスター、`docs/glossary.ja.md` を日本語版（先頭行 `ai-ddd-translation` ヘッダで `sha256` 連動）として管理されている。`src/glossary.js` の `ai-ddd glossary --check` は以下を検査する。

- 必須 `Term ID`（`USDM`, `Request`, `Issue`, `Requirement Specification`, `Design`）が英語版に存在すること
- `^\|\s*Term ID\s*\|` で始まる表から抽出した `Term ID` の集合が英語版・日本語版で一致すること
- 相対リンクが有効であること、および日本語版の `sha256` が英語版のハッシュと一致すること

## Goals / Non-Goals

**Goals:**
- `USDM` を本来の意味（要求・理由・説明・仕様を階層化する要求仕様記述手法）で正確に定義し、OpenSpec の記法（`### Requirement:` + SHALL/MUST + `#### Scenario:` GIVEN/WHEN/THEN）と切り分ける。
- IPA 標準（要求 → 要件 → 仕様 → 設計）と USDM（要求 → 仕様）および AI-DDD 成果物の対応関係を表で明示する。
- `Specification`（仕様）を独立した `Term ID` として追加し、`Request` / `Requirement` / `Specification` / `Requirement Specification` / `Scenario` / `Design` の循環定義・曖昧さを解消する。

**Non-Goals:**
- AI-DDD に存在しない USDM シート識別子（`R01` / `S01-01-01` や `Specification Label`）や投影規約を新たに導入すること。
- `src/glossary.js` の `REQUIRED_TERM_IDS` や `openspec/specs/project-glossary/spec.md` の機械検査要件を変更すること。

## Decisions

### 1. 案A（USDM を構造化手法として正確に定義し、OpenSpec 記法と分離）の採用
- **選択**: `USDM` は本来の要求仕様記述手法として定義し、AI-DDD では「要求から検証可能な仕様へ階層的に落とし込む考え方」を取り入れつつ、記述形式として OpenSpec（`### Requirement:` + SHALL/MUST + `#### Scenario:`）を採用する形に整理する。
- **代替案（案B）**: `USDM` を必須用語から外し「OpenSpec 仕様記法」へ全面置換する案。既存の `project-glossary` spec、`src/glossary.js`、および関連 Issue（`ISS-0005` / `ISS-0007` / `ISS-0012`）への影響が大きいため不採用。

### 2. IPA × USDM × AI-DDD 対応表の配置と `Specification` の追加
- **選択**: `Platform Meta Terms`（プラットフォームのメタ用語）節の冒頭（用語表の直前）に、要求・課題・要件・仕様・設計の対応表を配置する。用語表には `Specification` を追加し、既存の `USDM`・`Request`・`Issue`・`Requirement`・`Requirement Specification`・`Scenario`・`Design` の定義を改訂する。
- **制約への配慮**: `src/glossary.js` は `^\|\s*Term ID\s*\|` を用語表の開始行としてパースするため、新規追加する対応表の第 1 列ヘッダは `Layer`（日本語版は `層`）とし、`Term ID` 列とは衝突させない。

### 3. 英語マスター優先更新と翻訳ハッシュ同期
- **選択**: まず `docs/glossary.md` を更新し、続けて `docs/glossary.ja.md` を同内容で更新した上で、`docs/glossary.md` の SHA-256 を `ai-ddd-translation` ヘッダに反映する。

## Risks / Trade-offs

- **[Risk] 新設する対応表が `Term ID` 表として誤パースされる** → 第 1 列ヘッダを `Layer` / `層` にし、`ai-ddd glossary --check --target .` で検査通過を確認する。
- **[Risk] 英語版と日本語版の `Term ID` 集合または `sha256` が不整合になる** → 翻訳ハッシュ更新後に `ai-ddd glossary --check --target .` と `npm test` を実行して検証する。
