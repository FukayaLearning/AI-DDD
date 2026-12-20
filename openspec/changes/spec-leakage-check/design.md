# Design

## Module `src/leakage.js`
- `DEFAULT_LEAKAGE_RULES`:
  - `error-code`: `/\b(?:ERR|E)_[A-Z0-9_]+\b/g`
  - `arch-role`: `/\b(?:Controller|Repository|Mapper|Gateway|DTO)\b/g`
  - `tech-term`: `/\b(?:SELECT|INSERT|UPDATE|DELETE|HTTP|HTTPS|JSON|YAML|SQL|Playwright|React|Vue|Angular|Express|FastAPI|PostgreSQL|MySQL|Redis|Docker)\b/g`
- `findSpecFiles(root)`: collects `spec.md` files under `openspec/specs/` and active `openspec/changes/<change>/specs/`, skipping `archive/`, `i18n/`, and any `spec.<locale>.md` translation file (ISS-0021-FEATURE#2 Option A).
- `checkSpecLeakage(targetDir, cfg = {})`:
  - Respects `cfg.enabled === false` (returns `[]`).
  - `allowlist`: `Set` of exact terms to ignore (ISS-0021-FEATURE#1 Option B).
  - `denylist`: array of extra terms compiled as word-boundary regexes.
  - Reports `[Spec Leakage] <rel>:<line> '<match>' (<rule>)` for every finding.

## Integration in `src/verifier.js`
- In the DDD project path (after `verifyModelIntegrity`), call `checkSpecLeakage(absTarget, loadedCfg.config?.specLeakage)` and push findings to `v2Sink` (errors on schema v2+ projects, warnings otherwise).
- Root `AI-DDD` platform repo uses `verification.profile === "docs"`, so its platform specs (which legitimately mention YAML/JSON/HTTP/Playwright) are not flagged (ISS-0021-FEATURE#3 Option B).
