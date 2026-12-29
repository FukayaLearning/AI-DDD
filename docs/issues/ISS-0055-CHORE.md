---
id: ISS-0055-CHORE
status: hold
category: DOC
agreed: 2026-12-29
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/55
title: "Polish glossary representation table (IPA reference) and USDM label definitions"
title_ja: "用語集の表現対応表（IPA言及）と USDM ラベル定義を精緻化する"
---

# ISS-0055-CHORE: Polish glossary representation table (IPA reference) and USDM label definitions

## Request

Polish the representation mapping table and `USDM` definition in `docs/glossary.md` and `docs/glossary.ja.md` to remove unreferenced IPA attribution and clarify USDM label types.

## Problem

- The representation mapping table in `docs/glossary.md` / `docs/glossary.ja.md` uses `General Requirements Engineering (e.g., IPA, Reference)` / `一般的な要求工学（IPA 等）の概念（参考）` without citing a specific IPA document, which can be misread as IPA defining the mapping.
- The `USDM` definition refers abstractly to `labels` / `ラベル` instead of specifying specification labels and keyword labels.

## Expected State

- The reference column header in `docs/glossary.md` / `docs/glossary.ja.md` either removes the unreferenced IPA mention or cites concrete source documents according to the decided parameter.
- The `USDM` definition explicitly names specification labels and keyword labels (`specification labels, and keyword labels` / `仕様ラベル・キーワードラベル`).
- `docs/glossary.ja.md` translation `sha256` is updated and `ai-ddd glossary --check --target .` passes.

## Parameters

* [ ] 1. Handling of the IPA reference in the representation mapping table column header
  * [ ] Option A: Remove the IPA mention and use "General Requirements Engineering (Reference)" / "一般的な要求工学の概念（参考）" (Recommended: avoids version dependency and link rot to external IPA publications while preventing the impression that IPA defines this mapping)
  * [ ] Option B: Keep the IPA mention and add links to specific IPA source documents (Note: requires maintaining external document URLs and version references)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/55
- Related: #5
- Agreed date: 2026-12-29
