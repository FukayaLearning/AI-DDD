# Proposal

## Why

直前の改訂（`clarify-glossary-usdm-ipa`）のレビューにより、`docs/glossary.md` および `docs/glossary.ja.md` の対応表と定義文に以下の曖昧さ・過大な断定が残っていることが判明した。

1. USDM の「要求・下位要求」と OpenSpec の `### Requirement:` が同義・別段階のように読める箇所がある。
2. `Specification` の AI-DDD 成果物欄に `#### Scenario:` が混在しており、「仕様」と「検証例」の境界が曖昧になっている。
3. 出典を明記せずに「IPA での対応」「IPA の〜に相当」と断定しており、公式定義との厳密な同値関係を主張しているように見える。
4. `USDM` の説明に階層・仕様グループ・カテゴリ・ラベル等の構造要素が不足している。
5. `Issue` の定義が「要求起点の問題」に限定されており、バグ・品質改善・文書整備（`BUG` / `QUAL` / `DOC` 等）も扱う実態より狭い。

## What Changes

- `docs/glossary.md` および `docs/glossary.ja.md` の層対応表を「AI-DDD での表現方法の対応表（同義・1対1対応ではない）」として整理する。
  - 列名を「一般的な要求工学（IPA 等）の概念（参考）」に改め、断定を避けて注記を追加する。
  - `Requirement` 行で「USDM の要求 ≠ OpenSpec の `Requirement`（AI-DDD での再構成先）」であることを明示する。
  - `Specification` 行の成果物欄から `#### Scenario:` を外し（SHALL/MUST で記述する規範的な振る舞い・条件・制約）、`Scenario` 行を独立させて「仕様を検証する例」として分離する。
- `USDM` の定義に「要求の階層、仕様グループ、カテゴリ、ラベル等で構造化する手法」を補う。
- `Issue` の定義を「要求や観測された問題・変更ニーズを管理する AI-DDD の運用単位（USDM の構成要素ではない）」へ改訂する。
- `docs/glossary.ja.md` の `ai-ddd-translation` `sha256` ヘッダを同期する。

## Capabilities

### New Capabilities
- None

### Modified Capabilities
- None（純粋なドキュメント定義の精緻化であり、`project-glossary` の機械検査要件や CLI の振る舞いは変更しない。`.openspec.yaml` に `skip_specs: true` を設定する）

## Impact

- `docs/glossary.md`
- `docs/glossary.ja.md`
