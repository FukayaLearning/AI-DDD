# AI-DDD — OpenSpec × DDD Platform

A reusable **OpenSpec × Domain-Driven Design (DDD)** workflow platform combining a custom OpenSpec schema (`ddd-driven`), a Node.js initializer and governance verifier CLI (`ai-ddd`), multi-agent role rules (`skills/ddd-workflow/SKILL.md`), and end-to-end **Ordering Bounded Context** reference examples in **TypeScript, Python, Go, and Rust**.

For the design rationale behind these choices, see [`docs/concept.md`](docs/concept.md) (English) and [`docs/concept.ja.md`](docs/concept.ja.md) (Japanese). The README covers How; the concept covers Why.

## Key Architecture & Principles

- **1 Repository = 1 Bounded Context (platform convention)**: This is a platform convention, not a universal DDD rule. Cross-repository OpenSpec federation is documented as `T.B.D.` in `docs/domain/context-map.md`; specs live under `openspec/specs/<bounded-context>/<capability>/spec.md`. Core Domain, Generic/Supporting Subdomains, and distillation decisions are recorded in the context map; Shared Kernel is reserved for cross-context model subsets, not intra-context utility code.
- **5-Stage `ddd-driven` Schema (v4)**: `proposal -> specs -> design -> test-plan -> tasks` with embedded Strategic DDD (`docs/domain/ubiquitous-language.md`, `docs/domain/context-map.md`), Tactical DDD model-integrity contracts (aggregate encapsulation, create/reconstitute factories, identity equality, value-object validation, domain-event lifecycle, compensation, optimistic concurrency), and design-time test planning.
- **Module-Subdivided 4-Layer Architecture**: `domain/shared` + `domain/{entities,value_objects,services,repositories}/<aggregate>` (zero dependencies, aggregate isolation), `application/{services,ports,dtos}/<aggregate|shared>` (UseCases mapped 1-to-1 to OpenSpec `#### Scenario:` with `@implements REQ-...`), `infrastructure/{repositories/<aggregate>,gateways/<external-context>,mappers/<aggregate|external-context>,drivers/<technology>}`, `presentation/{controllers,views,i18n}/<resource|shared>` (localized Web UI), and `main` (composition root).
- **Base + Supported Languages (`--base-locale`, `--supported-locales`)**: A required base language (`locale.base`, any BCP 47 tag, default `en`) plus optional supported languages (`locale.supported`, default none). Base documents are authored in the base language; translations for each supported language live under `i18n/<locale>/` (changes) and `<basename>.<locale>.md` (persistent docs) with SHA-256 staleness verification. The Web UI generates a catalog for the base and every supported language, tracks base catalog SHA-256 hashes in `presentation/i18n/translations.lock.json` (updated via `ai-ddd i18n stamp`), renders the base language by default, and can switch via `APP_LOCALE`. Derived files/catalogs outside `locale.supported` emit non-blocking `[Unsupported Translation Locale]` warnings.
- **Traceability & Test Specifications**: `REQ-` / `SCN-` / `UT-` / `IT-` IDs link specs, `docs/testing/{unit,integration}/` test specifications (including a 7-category abnormal-path checklist), automated tests, and `@implements` UseCases via `ai-ddd trace`.
- **`Result<T, E>` Error Handling**: All expected domain and infrastructure failures are returned as typed values across all 4 languages.
- **3-Part Infrastructure Separation**:
  1. Pure Mappers / ACL converters (mock-free 100% C1 unit tests)
  2. Minimal branchless `infrastructure/drivers/` (raw I/O only; zero `if`/`switch`/`match` branches)
  3. DI Repositories & ACL Gateways (abnormal paths tested via mock drivers to 100% C1 coverage)
- **Presentation Web UI Testing (Mock × Headless Browser)**: Launch the real SSR HTTP server with DI-injected Mock UseCases, execute real headless Chromium/Playwright browser interactions across all UI and error branches, and capture C1 coverage directly.
- **C1 100% Governance (`ai-ddd verify`)**:
  - Zero inline coverage suppression directives (`v8 ignore`, `istanbul ignore`, `c8 ignore`, `pragma: no cover`, `#[coverage(off)]`, `//go:build ignore`)
  - Only `infrastructure/drivers/` and `main` may be excluded in centralized coverage config (verified in distribution integration tests)
  - Zero branching logic allowed inside `infrastructure/drivers/`
  - DDD model-integrity checks: aggregate/value-object encapsulation, domain-event dispatch or explicit record-only declaration, and ubiquitous-language term/identifier consistency (configurable for false positives)
- **Specification Language**: Specs describe observable domain behavior in Ubiquitous Language and do not name internal classes, error codes, framework names, SQL/HTTP details, or rendering technology.
- **3-Role Multi-Agent Workflow**:
  - **Main Agent**: Continuous context authoring (`proposal` through 4-layer TDD implementation)
  - **Execution Subagent** (`flash`/`flash_lite`): Mechanical builds, `ai-ddd verify`, C1/browser suites, integration tests
  - **Independent Review Subagent** (`pro`, zero prior context): Unbiased file-only audit of specs, Ubiquitous Language, and C1 governance
- **Git Branching & Per-Task Commits (`openspec-apply`)**: When under Git control (omitted if not under Git control), `openspec-apply` confirms working-branch creation with the user and commits post-propose planning artifacts before Task 1, then commits after each individual task completes.

## Repository Layout

- `schemas/ddd-driven/`: Custom OpenSpec schema (v4) and artifact templates (`proposal.md`, `spec.md`, `design.md`, `test-plan.md`, `tasks.md`)
- `skills/ddd-workflow/SKILL.md`: AI agent workflow skill deployed to Antigravity, Claude Code, Hermes Agent, and GitHub Copilot
- `bin/ai-ddd.js`, `src/`: Zero-dependency Node.js CLI (`init`, `verify`, `trace`, `doctor`, `pr-scope`, `i18n stamp`, `install-schema`) and clean 4-language × 3-distribution (`docker`, `binary`, `library`) skeleton generators
- `examples/{typescript,python,go,rust}/`: Full Ordering Bounded Context reference implementations with archived OpenSpec specs, domain docs, 4-layer source, unit/browser tests, and integration tests
- `docs/concept.md` / `docs/concept.ja.md`: The AI-DDD concept (Why), explaining the design rationale behind the workflow and governance choices
- `docs/glossary.md` / `docs/glossary.ja.md`: Platform meta vocabulary (English base + Japanese sibling) covering USDM, the request/issue/requirement-specification/design layers, DDD terms, and tools/agents; checked by `ai-ddd glossary --check`
- `openspec/`: Standard `spec-driven` OpenSpec workspace managing the `AI-DDD` platform itself

## CLI Usage

```bash
# Link or invoke directly with Node.js >= 22
node bin/ai-ddd.js init \
  --target /path/to/my-context \
  --name my-context \
  --context my-context \
  --lang typescript \
  --dist docker \
  --yes

# Verify layer dependencies, module structure, translations, test specs, traceability, and drivers/
node bin/ai-ddd.js verify --target /path/to/my-context

# Generate traceability matrix (docs/traceability/matrix.md) and check for gaps
node bin/ai-ddd.js trace --target /path/to/my-context --check

# Generate docs/roadmap.md and docs/roadmap.ja.md from docs/issues/
node bin/ai-ddd.js roadmap --write --target /path/to/my-context

# Verify issue IDs, front-matter, proposal Issue: lines, and roadmap freshness
node bin/ai-ddd.js roadmap --check --target /path/to/my-context

# Verify glossary term IDs, translation freshness, and relative links
node bin/ai-ddd.js glossary --check --target /path/to/my-context

# Inspect local verification toolchains and versions (add --dist docker / --require-all as needed)
node bin/ai-ddd.js doctor --target /path/to/my-context

# Verify PR scope (1 PR = 1 change) and size thresholds (50 files / 2000 lines)
node bin/ai-ddd.js pr-scope --target /path/to/my-context --base origin/master
```

Supported flags for `init`:
- `--lang`: `typescript` | `python` | `go` | `rust`
- `--dist`: `docker` | `binary` | `library`
- `--base-locale`: Required base language (BCP 47 tag, default: `en`)
- `--supported-locales`: Optional comma-separated supported languages (BCP 47 tags, default: none; must not contain the base language)
- `--locale`: Legacy alias (`base=en`, `supported=[<locale>]` unless `en`); cannot be combined with `--base-locale` / `--supported-locales`
- Config: `ai-ddd.config.json` stores `locale: { base, supported }` (legacy `{ master, user }` is converted on load)
- `--context-code`: Short uppercase prefix for IDs (default: first 3 letters of `--context`)
- `--tools`: Comma-separated list (default: `antigravity,claude,hermes,github-copilot`)
- `--global-schema`: Also deploy `ddd-driven` to `${XDG_DATA_HOME:-~/.local/share}/openspec/schemas/ddd-driven`

### Issue roadmap

Agreed issues are recorded as one file per issue under `docs/issues/ISS-<NNNN>-<TYPE>.md` (`<NNNN>` = zero-padded GitHub Issue number, `<TYPE>` = `CHORE` / `FEATURE` / `HOTFIX`). Each file carries front-matter `id`, `status`, `category`, `agreed`, `change`, `source`, `title`, and `title_ja`. `docs/roadmap.md` (English base) and `docs/roadmap.ja.md` are generated views; do not edit them by hand. `done` and `rejected` issues are omitted. Projects without `docs/issues/` are skipped by `ai-ddd roadmap --check`. The full workflow rules (GitHub Issue vs pre-issue, parameter format, numbering, and synchronization) are defined in `docs/issue-rules.md`.

### Glossary

Platform-specific terms are defined in [`docs/glossary.md`](docs/glossary.md) (English base) and [`docs/glossary.ja.md`](docs/glossary.ja.md) (Japanese sibling). Bounded Context domain terms remain in each context's `docs/domain/ubiquitous-language.md`; the glossary links to the reference ULs and does not duplicate domain definitions. `ai-ddd glossary --check --target <dir>` verifies required term IDs, English/Japanese term parity, translation freshness (`ai-ddd-translation` header), and relative links and anchors. Projects without `docs/glossary.md` are skipped.

### Pre-review sync

Before opening a pull request, sync the base branch, regenerate the generated roadmap, and check PR scope:

```bash
git fetch origin
git merge origin/master   # or the PR base branch
node bin/ai-ddd.js roadmap --write --target .
node bin/ai-ddd.js roadmap --check --target . --base origin/master
node bin/ai-ddd.js pr-scope --target . --base origin/master
```

Commit any regenerated `docs/roadmap.md` / `docs/roadmap.ja.md` changes. The `PR pre-review sync` GitHub Actions workflow enforces the same checks: it fetches the base branch, runs `roadmap --check --base`, runs `ai-ddd pr-scope` (with `review:exception` label and PR body check), fails when regeneration produces a diff, and runs `npm test -- --require-all` and `npm run verify:examples`.

### PR scope and size check

Each PR must modify at most 1 OpenSpec change (`openspec/changes/<name>/` or `openspec/changes/archive/<name>/`), checked locally via `git diff --numstat -z`:

- PRs touching 2 or more changes fail with `[Multiple Changes]` unless **both** the `review:exception` label is applied **and** a non-placeholder rationale is recorded under `## Exception Reason` (or `Exception-Reason: ...`) in the PR body.
- PRs exceeding `50` changed files or `2000` total changed lines emit `[PR Size Warning]`.
- Customize thresholds locally with `--max-files <n>` / `--max-lines <n>` (non-negative integers), or pass `--pr-body-file <file>` with `--allow-multiple` to test the CI exception flow.

### Local toolchain parity with CI

To avoid local passes failing later in CI, check prerequisite tools (`node`, `go`, `python`, `cargo`, `docker`, and Playwright Chromium) before running the full test suite:

- Install Playwright Chromium with `npx playwright install --with-deps chromium`, or point `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` / `PLAYWRIGHT_BROWSERS_PATH` to an existing browser installation.
- Default `npm test` warns when required toolchains are missing; pass `--require-all` (`npm test -- --require-all`) to match CI and fail on missing required toolchains.
- Docker is required only when `--dist docker` is passed or `distribution: "docker"` is configured in `ai-ddd.config.json` (or `Distribution: docker` in `openspec/config.yaml`).

## Verification Commands

```bash
# Inspect local toolchains and versions (add --dist docker / --require-all as needed)
node bin/ai-ddd.js doctor

# Verify PR scope (1 PR = 1 change) and size thresholds
node bin/ai-ddd.js pr-scope --target . --base origin/master

# Run CLI + skeleton tests and all reference example suites (warns on missing toolchains)
npm test

# Match CI: fail when any required toolchain (including Playwright Chromium) is missing
npm test -- --require-all

# Verify governance across all four language examples
npm run verify:examples

# Verify the platform glossary (English base + Japanese sibling)
node bin/ai-ddd.js glossary --check --target .

# Validate root OpenSpec change
openspec validate strengthen-engineering-governance --strict
```

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.
