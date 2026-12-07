# Evidence: Task 4.2

- Task: 4.2 [verify] Review the glossary references and wording in README, AGENTS.md, and CLAUDE.md.
- Commit: 96b27f4
- Files:
  - `README.md`
  - `AGENTS.md`
  - `CLAUDE.md`
- Command: `diff AGENTS.md CLAUDE.md`, relative-link existence checks, `node bin/ai-ddd.js glossary --check --target .`
- Result: PASS (see `review.md`)
- Viewpoints:
  - README points to the glossary from the repository layout, CLI usage, a dedicated Glossary section, and verification commands.
  - AGENTS.md and CLAUDE.md stay identical and both direct agents to `docs/glossary.md` before asking a human about terminology.
  - The 2-layer boundary is stated consistently: platform meta terms in the glossary, Bounded Context domain terms only in the UL.
  - The referenced glossary files exist and `glossary --check` passes.
