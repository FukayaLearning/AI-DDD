# Evidence: task 3.3

- Task: 3.3 [verify] Review documentation consistency for the pre-review sync mechanism.
- Commit: a70718c
- Files:
  - `README.md`
  - `AGENTS.md`
  - `CLAUDE.md`
  - `.github/workflows/pr-check.yml`
- Command: `grep -n "Pre-review sync\|git fetch origin\|roadmap --write --target\|roadmap --check --target . --base" README.md`, `grep -n "Pre-review sync" AGENTS.md CLAUDE.md`, `grep -n "git fetch origin\|roadmap --check --target . --base\|roadmap --write\|git diff --exit-code\|npm test\|npm run verify:examples" .github/workflows/pr-check.yml`, `diff AGENTS.md CLAUDE.md`, `node bin/ai-ddd.js roadmap --check --target . --base origin/master`
- Result: PASS

## Viewpoints

| Viewpoint | Files | Expected | Observed | Result |
| :-- | :-- | :-- | :-- | :-- |
| README documents the pre-review commands | `README.md` | `git fetch origin`, `roadmap --write`, `roadmap --check --base` appear | lines 75-83 show all three | PASS |
| README explains the CI gate | `README.md` | the workflow is named and its checks are described | line 85 describes the workflow | PASS |
| AGENTS.md documents the pre-review step | `AGENTS.md` | fetch, merge, write, check, commit, and CI gate are documented | line 61 covers all six points | PASS |
| CLAUDE.md matches AGENTS.md | `CLAUDE.md` | same content as AGENTS.md | line 61 matches; `diff` reports `IDENTICAL` | PASS |
| Workflow implements the documented steps | `.github/workflows/pr-check.yml` | fetch base, `--base` check, regenerate + diff, tests, examples | lines 22-39 contain all required commands | PASS |
| CLI accepts `--base` and the repo passes | `src/cli.js`, `src/roadmap.js` | `roadmap --check --target . --base origin/master` passes on an up-to-date branch | `PASS: Roadmap verification succeeded (9 issues, 1 proposals)` | PASS |
| Local base name is consistent | `README.md`, workflow | local example uses `origin/master` and notes the PR base; CI uses `github.base_ref` | README says "or the PR base branch"; workflow uses `github.base_ref` | PASS |
