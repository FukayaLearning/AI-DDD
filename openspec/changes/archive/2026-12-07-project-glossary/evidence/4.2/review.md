# Review: Task 4.2

## Scope

- Target files: `README.md`, `AGENTS.md`, `CLAUDE.md`
- Reference: `docs/glossary.md`, `docs/glossary.ja.md`, `openspec/changes/project-glossary/specs/project-glossary/spec.md`

## Viewpoints

1. **Discoverability**: a reader or agent can find the glossary from the repository documentation.
2. **Agent instruction**: `AGENTS.md` and `CLAUDE.md` tell agents to check the glossary before asking a human to confirm a term.
3. **Layer boundary**: the references do not imply that domain proper nouns belong in the glossary.
4. **Link integrity**: the relative links and file references resolve.

## Expected

- `README.md` has a glossary reference in the repository layout, CLI usage, and a dedicated section, plus a verification command.
- `AGENTS.md` and `CLAUDE.md` are identical and contain a Terminology Reference section.
- The references say that Bounded Context domain terms stay in `docs/domain/ubiquitous-language.md`.
- `docs/glossary.md` and `docs/glossary.ja.md` exist, and `ai-ddd glossary --check --target .` passes.

## Actual

- `README.md` lists `docs/glossary.md` / `docs/glossary.ja.md` in the repository layout, shows `glossary --check` in CLI usage, adds a Glossary section with Markdown links, and adds a verification command.
- `AGENTS.md` and `CLAUDE.md` are byte-identical and both end with section 6, Terminology Reference.
- Both agent files state that platform meta terms are in the glossary, domain terms are only in the UL, and agents should check the glossary first.
- `docs/glossary.md` and `docs/glossary.ja.md` exist; `glossary --check --target .` reports PASS with 40 English and 40 Japanese terms.

## Verdict

PASS. The glossary is discoverable from the README and from the agent rules, the 2-layer boundary is stated consistently, and the referenced files and links resolve.
