# AGENTS.md — AI-DDD Repository Instructions

## 1. Mandatory Default: Route All Change Requests Through OpenSpec Skills

In this repository (`openspec/` is initialized), **every user request that modifies files, behavior, architecture, schemas, skills, tests, or documentation MUST be translated into and executed via the appropriate OpenSpec skill workflow**, even when the user does **not** explicitly mention OpenSpec, a skill name (`openspec-*`), or a slash command (`/opsx-*`).

- **Override of built-in "Auto-selected" fallback**: The OpenSpec skill files contain an `Auto-selected` branch intended for uninitialized repositories (`"root": null`). Because this repository is OpenSpec-managed, **never fall back to bypassing OpenSpec**. Treat every change request as if the user explicitly invoked OpenSpec.
- **Read-only questions**: Purely informational, read-only requests (e.g., explaining code, checking status, summarizing files with zero edits) may be answered directly without creating an OpenSpec change.

### Intent-to-Skill Routing Table

| User Intent | Skill to Execute | Skill File |
| :--- | :--- | :--- |
| Investigate ideas, clarify requirements, analyze trade-offs, discuss architecture | `openspec-explore` | `.agents/skills/openspec-explore/SKILL.md` |
| Propose a new feature, capability, or standalone change (`proposal`, `specs`, `design`, `test-plan`, `tasks`) | `openspec-propose` | `.agents/skills/openspec-propose/SKILL.md` |
| Modify scope, specs, design, or add tasks to an active change | `openspec-update-change` | `.agents/skills/openspec-update-change/SKILL.md` |
| Implement code, edit files, fix bugs, write tests, or continue tasks | `openspec-apply-change` | `.agents/skills/openspec-apply-change/SKILL.md` |
| Sync delta specs from an active change into `openspec/specs/` | `openspec-sync-specs` | `.agents/skills/openspec-sync-specs/SKILL.md` |
| Finalize and archive a completed change | `openspec-archive-change` | `.agents/skills/openspec-archive-change/SKILL.md` |

- **When implementation is requested without an active plan/task**: Do **not** edit target implementation files directly. First run `openspec-propose` (for a new change) or `openspec-update-change` (to add/revise artifacts and tasks in an existing change), then execute `openspec-apply-change`.
- **Skill directory parity**: For agents configured under `.claude/skills/`, `.github/skills/`, or `.hermes/skills/`, use the corresponding `openspec-*` skill in that directory.

---

## 2. Exception: Direct File Editing (Explicit Opt-Out Only)

You MAY edit files directly without running OpenSpec skills **ONLY IF** the user explicitly instructs you to omit or bypass OpenSpec in their prompt (for example: *"OpenSpec を省略して直接編集して"*, *"without OpenSpec"*, *"skip OpenSpec"*, *"edit directly without openspec"*).

- Absent an explicit opt-out from the user, direct ad-hoc file editing outside an OpenSpec change/task workflow is **prohibited**.

---

## 3. Git Branching & Per-Task Commit Discipline (`openspec-apply-change`)

- **Base branch & merge policy**: Configured in `ai-ddd.config.json` (`git.baseBranch`, default `master`). Recommend **merge commits** (keep `squash_merge_commit_message=COMMIT_MESSAGES`; discourage squash) with subject format `<summary> (ISS-<NNNN>-<TYPE>, Change: <change>)`. See [docs/git-policy.md](docs/git-policy.md) for solo vs team branch protection.

When running `openspec-apply-change` (omit all Git steps if the workspace is not under Git control):

1. **Pre-Task Branch Hearing & Post-Propose Baseline Commit**:
   - Before starting the first pending task, confirm with the user whether to create/switch to a working branch (e.g., `feat/<change-name>`) or commit to the current branch.
   - Checkout the agreed branch and commit the pre-task state (all post-propose/post-update planning artifacts: `proposal.md`, `specs/`, `design.md`, `test-plan.md` if present, `tasks.md`) before executing Task 1.
2. **1-Task = 1-Commit Rule**:
   - Complete tasks sequentially. Immediately after each individual task is implemented, verified, and checked off (`- [ ]` -> `- [x]`) in `tasks.md`, commit that single task's changes (including the updated `tasks.md`) before moving to the next task.

---

## 4. Platform-Specific Conventions

- Root platform (`AI-DDD`) uses the `spec-driven` OpenSpec schema (`openspec/config.yaml`).
- Custom DDD schema (`schemas/ddd-driven/`) and `skills/ddd-workflow/SKILL.md` govern generated/example projects (`examples/{typescript,python,go,rust}/`); keep `examples/*` synchronized when modifying schema, config templates, or skills, and verify with `npm run verify:examples` and `npm test`.
- **Local toolchain parity with CI**: Run `node bin/ai-ddd.js doctor` (pass `--dist docker` when Docker distribution is required) to inspect prerequisite tools (`node`, `go`, `python`, `cargo`, `docker`, and Playwright Chromium via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, `PLAYWRIGHT_BROWSERS_PATH`, or `~/.cache/ms-playwright`). Default `npm test` warns on missing required toolchains; run `npm test -- --require-all` locally to match CI and fail on any missing required toolchain.

---

## 5. Issue Roadmap & Agreement Evidence

- **Issue ID**: `ISS-<NNNN>-<TYPE>` where `<NNNN>` is the zero-padded GitHub Issue number and `<TYPE>` is `CHORE` / `FEATURE` / `HOTFIX`. Type is assigned when the Issue is created and frozen thereafter. Issue numbers above 9999 use the `ISS2-` namespace.
- **Source of truth**: Agreed, startable issues are recorded as one file per issue at `docs/issues/ISS-<NNNN>-<TYPE>.md`. Each file has front-matter `id`, `status`, `category`, `agreed`, `change`, `source`, `title`, and `title_ja`. `status` is one of `ready` / `proposed` / `review` / `done` / `hold` / `rejected`; `category` is one of `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL`.
- **Agreement evidence**: Add the per-issue file only after a human explicitly says to start. The commit that adds the file is the durable agreement record; the GitHub Issue is supplementary.
- **GitHub Issue / pre-issue rules**: `docs/issue-rules.md` defines the workflow. A human instruction to register or update GitHub Issues and pre-issues is itself the agreement; do not withhold a pre-issue as "unagreed". Keep the GitHub Issue body synchronized with the pre-issue (update the body, not only comments). Keep issue parameters open with numbered options and recommendations; do not mark them decided without a human decision.
- **Generated roadmap**: `docs/roadmap.md` (English base) and `docs/roadmap.ja.md` are generated from `docs/issues/` by `ai-ddd roadmap --write`. Do not edit them by hand; resolve conflicts by regenerating. `done` and `rejected` issues are omitted.
- **Verification**: `ai-ddd roadmap --check` validates ID format, uniqueness, front-matter values, `change` existence, proposal `Issue:` lines, collisions, and roadmap freshness. Projects without `docs/issues/` are skipped.
- **Traceability**: proposals for roadmap-managed projects place `Issue: ISS-<NNNN>-<TYPE>` immediately after `# Proposal`. One issue maps to one requirement and one change; one requirement may have multiple `REQ-` IDs.
- **PR scope & size (`1 PR = 1 change`)**: Each PR must modify at most 1 OpenSpec change (`openspec/changes/<name>/` or `openspec/changes/archive/<name>/`). Run `node bin/ai-ddd.js pr-scope --target . --base origin/<base>` to verify locally via `git diff --numstat -z`; PRs touching 2 or more changes fail unless both the `review:exception` label and a documented reason (under `## Exception Reason` or `Exception-Reason: ...` in the PR body) are supplied, and PRs exceeding `50` changed files or `2000` total changed lines emit `[PR Size Warning]`.
- **Pre-review sync**: Before opening a pull request, run `git fetch origin`, merge the base branch, run `ai-ddd roadmap --write --target .`, `ai-ddd roadmap --check --target . --base origin/<base>`, and `ai-ddd pr-scope --target . --base origin/<base>`. Commit regenerated `docs/roadmap.md` / `docs/roadmap.ja.md`. The `PR pre-review sync` GitHub Actions workflow is the final gate: it fetches the base, checks `roadmap --check --base`, runs `ai-ddd pr-scope` (with `review:exception` label + PR body check), fails on regeneration diffs, and runs `npm test -- --require-all` / `npm run verify:examples`.

---

## 6. Terminology Reference

- Platform meta terms (USDM, the request/issue/requirement-specification/design layers, DDD strategic/tactical terms, and tools/agents) are defined in `docs/glossary.md` (English base) and `docs/glossary.ja.md` (Japanese sibling). Check them with `ai-ddd glossary --check --target .`.
- Bounded Context domain terms are defined only in `docs/domain/ubiquitous-language.md` (and `examples/*/docs/domain/ubiquitous-language.md`). The glossary does not duplicate them; follow the UL link for domain definitions.
- Before asking a human to confirm a project term, check `docs/glossary.md` first.
