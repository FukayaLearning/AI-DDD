<!-- ai-ddd-translation: source=../../design.md sha256=f35be2cee1fd3599e34783eb349abb93bd7f41946c4b8ead73b0bdd0a1714402 locale=ja -->

# 設計

## `src/leakage.js` モジュール
- `DEFAULT_LEAKAGE_RULES`:
  - `error-code`: `/\b(?:ERR|E)_[A-Z0-9_]+\b/g`
  - `arch-role`: `/\b(?:Controller|Repository|Mapper|Gateway|DTO)\b/g`
  - `internal-class`: `/\b[A-Z][a-zA-Z0-9]*(?:Service|Impl|Handler|Manager|Helper|Util|Utils|Factory|Builder|Adapter|Client|Dao|DAO|Dto|DTO|Entity|Model|Request|Response|Exception|Error|Validator|Processor|Provider|Resolver|Serializer|Deserializer|Store|Cache|Queue|Worker)\b/g`
  - `tech-term`: `/\b(?:SELECT|INSERT|UPDATE|DELETE|HTTP|HTTPS|JSON|YAML|SQL|Playwright|React|Vue|Angular|Express|FastAPI|PostgreSQL|MySQL|Redis|Docker)\b/g`
- `isEnglishSpecPath(relPath)`: `openspec/specs/**/spec.md` または `openspec/changes/<change>/specs/**/spec.md` のみを `true` とし、`archive/`・`i18n/`・翻訳ファイル `spec.<locale>.md` を除外する（ISS-0021-FEATURE#2 選択肢A）。
- `findSpecFiles(targetDir, options = {})`:
  - `options.changedFiles`（配列または `Set`）が指定された場合は、その集合に含まれる英語ベース仕様ファイルだけに厳密に絞り込む。
  - それ以外で `options.base` が指定された場合は、`<base>` との `git diff` および未コミット・未追跡ファイルから変更ファイルを解決する。
  - それ以外で `options.scanAll === true` の場合は、`openspec/specs/` と active な `openspec/changes/<change>/specs/` の両方をスキャンする。
  - 既定動作（ISS-0021-FEATURE#3 選択肢B の段階適用）: active な変更デルタ仕様（`openspec/changes/<change>/specs/`）のみをスキャンし、無関係な既存 `openspec/specs/` の漏洩で検証を失敗させない。
- `checkSpecLeakage(targetDir, cfg = {}, options = {})`:
  - `cfg.enabled === false` の場合は `[]` を返す。
  - `allowlist`: 除外する完全一致語の `Set`（ISS-0021-FEATURE#1 選択肢B）。
  - `denylist`: 単語境界正規表現として追加する禁止語配列。
  - 重複するルール一致は `(line, match)` 単位で重複排除する。
  - 検出時は `[Spec Leakage] <rel>:<line> '<match>' (<rule>)` を報告する。

## `src/config.js` の設定読み込み
- `loadProjectConfig()` は `config.specLeakage`（`{ enabled: boolean, allowlist: string[], denylist: string[] }`）を検証して返し、未指定時は `{ enabled: true, allowlist: [], denylist: [] }` を既定値とする。

## `src/verifier.js` および `src/cli.js` との統合
- `verifyProject(targetDir, options = {})` は `{ changedFiles: options.changedFiles, base: options.base }` を `checkSpecLeakage(absTarget, loadedCfg.config?.specLeakage, ...)` に渡し、`v2Sink` に追加する。
- `ai-ddd verify` は `--base <ref>` を `verifyProject` に引き渡す。
- ルート `AI-DDD` プラットフォームは `verification.profile === "docs"` のため、YAML/JSON/HTTP/Playwright を正当に記述するプラットフォーム自身の仕様は誤検出しない（ISS-0021-FEATURE#3 選択肢B）。
