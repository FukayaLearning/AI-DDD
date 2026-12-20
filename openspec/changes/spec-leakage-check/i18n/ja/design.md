<!-- ai-ddd-translation: source=../../design.md sha256=010e09c0276f8fd86f1ba1d7698bca335abf6fadcaac79a8cf1ee9ce7f896911 locale=ja -->

# 設計

## `src/leakage.js` モジュール
- `DEFAULT_LEAKAGE_RULES`:
  - `error-code`: `/\b(?:ERR|E)_[A-Z0-9_]+\b/g`
  - `arch-role`: `/\b(?:Controller|Repository|Mapper|Gateway|DTO)\b/g`
  - `tech-term`: `/\b(?:SELECT|INSERT|UPDATE|DELETE|HTTP|HTTPS|JSON|YAML|SQL|Playwright|React|Vue|Angular|Express|FastAPI|PostgreSQL|MySQL|Redis|Docker)\b/g`
- `findSpecFiles(root)`: `openspec/specs/` と active な `openspec/changes/<change>/specs/` 配下の `spec.md` を収集し、`archive/`・`i18n/`・翻訳ファイル `spec.<locale>.md` をスキップする（ISS-0021-FEATURE#2 選択肢A）。
- `checkSpecLeakage(targetDir, cfg = {})`:
  - `cfg.enabled === false` の場合は `[]` を返す。
  - `allowlist`: 除外する完全一致語の `Set`（ISS-0021-FEATURE#1 選択肢B）。
  - `denylist`: 単語境界正規表現として追加する禁止語配列。
  - 検出時は `[Spec Leakage] <rel>:<line> '<match>' (<rule>)` を報告する。

## `src/verifier.js` との統合
- DDD プロジェクト経路（`verifyModelIntegrity` の直後）で `checkSpecLeakage(absTarget, loadedCfg.config?.specLeakage)` を呼び出し、`v2Sink` に追加する。
- ルート `AI-DDD` プラットフォームは `verification.profile === "docs"` のため、YAML/JSON/HTTP/Playwright を正当に記述するプラットフォーム自身の仕様は誤検出しない（ISS-0021-FEATURE#3 選択肢B）。
