# Proposal

## Why

現在の `docs/glossary.md` および `docs/glossary.ja.md` では、`USDM` が GIVEN/WHEN/THEN と SHALL/MUST を用いる仕様記法として定義されており、本来の USDM（要求・理由・説明・仕様を階層化する要求仕様記述手法）の定義と乖離している。さらに、`Specification`（仕様）単独の定義が欠落しており、IPA 標準の「要求 → 要件 → 仕様 → 設計」と USDM の「要求 → 仕様」の対応が示されていないため、「要求」「要件」「仕様」の境界が曖昧になっている。

## What Changes

- `docs/glossary.md`（英語マスター）に「要求・課題・要件・仕様・設計」の関係（IPA・USDM・AI-DDD 成果物の対応）を明示する節（または対応表）を追加する。
- `docs/glossary.md` の `Platform Meta Terms` 表において、`USDM`・`Request`・`Issue`・`Requirement`・`Requirement Specification`・`Scenario`・`Design` の定義を案Aに沿って改訂し、`Specification`（仕様）を追加する。
- `docs/glossary.ja.md` を英語マスターに合わせて更新し、先頭の `ai-ddd-translation` ヘッダの `sha256` を更新する。
- 既存の必須用語ID（`USDM`, `Request`, `Issue`, `Requirement Specification`, `Design`）および `ai-ddd glossary --check` の検査仕様自体は変更しない。

## Capabilities

### New Capabilities
- None

### Modified Capabilities
- None（純粋なドキュメント定義の明確化であり、`project-glossary` の機械検査要件や CLI の振る舞いは変更しない。`.openspec.yaml` に `skip_specs: true` を設定する）

## Impact

- `docs/glossary.md`
- `docs/glossary.ja.md`
