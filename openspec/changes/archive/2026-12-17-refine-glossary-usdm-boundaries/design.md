# Design

## Context

動機については [proposal.md](proposal.md) の Why を参照。

`docs/glossary.md`（英語マスター）および `docs/glossary.ja.md`（日本語版）には、`src/glossary.js` の `ai-ddd glossary --check` による以下の制約がある。

- `^\|\s*Term ID\s*\|` で始まる表から抽出される `Term ID` 集合が日英で一致すること
- 必須 `Term ID`（`USDM`, `Request`, `Issue`, `Requirement Specification`, `Design`）が英語版に存在すること
- 日本語版先頭の `ai-ddd-translation` `sha256` が英語版の SHA-256 と一致すること

## Goals / Non-Goals

**Goals:**
- 対応表を「厳密な同値定義」ではなく「AI-DDD での表現方法の整理（参考）」として位置づけ、出典のない IPA 用語の断定を排除する。
- `USDM の要求 ≠ OpenSpec の Requirement` および `USDM の仕様 ≠ Scenario` を表と定義文の双方で明文化する。
- `USDM` の構造要素（要求階層・仕様グループ・カテゴリ・ラベル等）を補い、`Issue` を USDM 外の AI-DDD 運用単位として実態に合わせて定義する。

**Non-Goals:**
- `src/glossary.js` や `openspec/specs/project-glossary/spec.md` の変更。
- USDM シート用の別識別子（`R01` / `S01-01-01` や `Specification Label`）の導入。

## Decisions

### 1. 対応表の列名・注記・行構成の調整
- **選択**: 対応表の第 1 列は引き続き `Layer` / `層` とし（`Term ID` パーサとの衝突回避）、列名を「一般的な要求工学（IPA 等）の概念（参考）」/「General Requirements Engineering (e.g., IPA, Reference)」とする。表の直後に「同義・1対1対応ではなく AI-DDD での表現方法の対応」である旨の注記を置く。
- **行構成**: `Specification` 行の AI-DDD 成果物欄から `#### Scenario:` を取り除き（SHALL/MUST で記述する規範的な振る舞い・条件・制約に限定）、新たに `Scenario` 行を追加して「要件・仕様を検証する例（`#### Scenario:`）」を分離する。

### 2. `USDM`・`Issue`・`Requirement`・`Specification` の定義文の精緻化
- `USDM`: 要求・理由・説明・仕様に加え、要求の階層、仕様グループ、カテゴリ、ラベル等で構造化する手法であることを明記する。
- `Issue`: 「要求起点の問題」に限定せず、「要求や観測された問題・変更ニーズを管理する AI-DDD の運用単位（USDM の構成要素ではない）」とする。
- `Requirement`: 「USDM の要求要素を AI-DDD では OpenSpec の `### Requirement:` ブロックとして再構成する（USDM の要求そのものと同義ではない）」と明記する。
- `Specification`: `#### Scenario:` と分離し、規範的な振る舞い・条件・制約の記述であることを明確にする。

## Risks / Trade-offs

- **[Risk] 英語版の修正後に日本語版の `sha256` 同期や `Term ID` 一致が崩れる** → `docs/glossary.md` と `docs/glossary.ja.md` を順に更新し、`node bin/ai-ddd.js glossary --check --target .` で確認する。
