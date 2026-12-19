# Evidence: Task 3.4

- Task: 3.4 [verify] Verify roadmap consistency and GitHub Issue #30 title/body sync against docs/issues/ISS-0030-CHORE.md.
- Commit: 16f9850
- Files:
  - `docs/issues/ISS-0030-CHORE.md`
  - `docs/roadmap.md`
  - `docs/roadmap.ja.md`
  - `openspec/changes/add-repository-license/proposal.md`
- Command: `./check.sh` (offline roadmap/pre-issue check) + `gh issue view 30 --json title,body` comparison (see `review.md`)
- Result: PASS (see `result.txt` and `review.md`)
- Viewpoints:
  - `node bin/ai-ddd.js roadmap --check --target .` passes (21 issues, 1 proposal).
  - `docs/issues/ISS-0030-CHORE.md` uses `status: proposed`, `change: add-repository-license`, `## パラメーター` (zero `## 未決`), and 4 checked parameters.
  - Both `docs/roadmap.md` and `docs/roadmap.ja.md` show `add-repository-license | proposed` for `ISS-0030-CHORE`.
  - GitHub Issue #30 title and body match `docs/issues/ISS-0030-CHORE.md` (body length: 2064 chars).
