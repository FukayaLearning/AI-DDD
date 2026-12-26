# Design

## Module `src/leakage.js`
- `DEFAULT_LEAKAGE_RULES`:
  - `error-code`: `/\b(?:ERR|E)_[A-Z0-9_]+\b/g`
  - `arch-role`: `/\b(?:Controller|Repository|Mapper|Gateway|DTO)\b/g`
  - `internal-class`: `/\b[A-Z][a-zA-Z0-9]*(?:Service|Impl|Handler|Manager|Helper|Util|Utils|Factory|Builder|Adapter|Client|Dao|DAO|Dto|DTO|Entity|Model|Request|Response|Exception|Error|Validator|Processor|Provider|Resolver|Serializer|Deserializer|Store|Cache|Queue|Worker)\b/g`
  - `tech-term`: `/\b(?:SELECT|INSERT|UPDATE|DELETE|HTTP|HTTPS|JSON|YAML|SQL|Playwright|React|Vue|Angular|Express|FastAPI|PostgreSQL|MySQL|Redis|Docker)\b/g`
- `isEnglishSpecPath(relPath)`: returns `true` only for `openspec/specs/**/spec.md` or `openspec/changes/<change>/specs/**/spec.md`, excluding `archive/`, `i18n/`, and any `spec.<locale>.md` translation file (ISS-0021-FEATURE#2 Option A).
- `findSpecFiles(targetDir, options = {})`:
  - If `options.changedFiles` is provided (array or `Set`), filters strictly to matching English base spec files in that set.
  - Else if `options.base` is provided, resolves changed files via `git diff` against `<base>` plus uncommitted/untracked files.
  - Else if `options.scanAll === true`, scans both `openspec/specs/` and active `openspec/changes/<change>/specs/`.
  - Default (incremental adoption per ISS-0021-FEATURE#3 Option B): scans active change delta specs under `openspec/changes/<change>/specs/` only, so unrelated pre-existing `openspec/specs/` files do not fail verification.
- `checkSpecLeakage(targetDir, cfg = {}, options = {})`:
  - Respects `cfg.enabled === false` (returns `[]`).
  - `allowlist`: `Set` of exact terms to ignore (ISS-0021-FEATURE#1 Option B).
  - `denylist`: array of extra terms compiled as word-boundary regexes.
  - Deduplicates identical `(line, match)` findings across overlapping rules.
  - Reports `[Spec Leakage] <rel>:<line> '<match>' (<rule>)` for every finding.

## Configuration in `src/config.js`
- `loadProjectConfig()` validates and returns `config.specLeakage` with shape `{ enabled: boolean, allowlist: string[], denylist: string[] }`, defaulting to `{ enabled: true, allowlist: [], denylist: [] }`.

## Integration in `src/verifier.js` and `src/cli.js`
- `verifyProject(targetDir, options = {})` passes `{ changedFiles: options.changedFiles, base: options.base }` to `checkSpecLeakage(absTarget, loadedCfg.config?.specLeakage, ...)` and pushes findings to `v2Sink` (errors on schema v2+ projects, warnings otherwise).
- `ai-ddd verify` forwards `--base <ref>` to `verifyProject`.
- Root `AI-DDD` platform repo uses `verification.profile === "docs"`, so its platform specs (which legitimately mention YAML/JSON/HTTP/Playwright) are not flagged (ISS-0021-FEATURE#3 Option B).
