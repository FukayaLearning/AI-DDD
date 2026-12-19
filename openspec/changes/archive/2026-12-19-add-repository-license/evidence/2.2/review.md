# Review: Task 2.2

## Scope

- Target files: `README.md`, `LICENSE`, `examples/`, `skills/ddd-workflow/SKILL.md`, `.agents/`, `.claude/`, `.github/`, `.hermes/`
- Commit reviewed: `04ac0cb`
- Reference: `ISS-0030-CHORE` parameters 1, 2, 3 (Option A)

## Viewpoints

1. **Language & placement**: `README.md` is English-only, so `## License` should be written in English at the end of the file.
2. **Clarity & link integrity**: The section states MIT License and links to `[LICENSE](LICENSE)`, which must exist at the repository root.
3. **Out-of-scope isolation**: No changes in `examples/*`, `skills/ddd-workflow/SKILL.md`, or bundled OpenSpec skills (`.agents/`, `.claude/`, `.github/`, `.hermes/`).
4. **Upstream attribution preservation**: All bundled OpenSpec skill `license: MIT` frontmatter lines remain unmodified.

## Expected

- `README.md` ends with `## License` stating MIT License and linking to `[LICENSE](LICENSE)`.
- `LICENSE` exists at the repository root.
- `git diff origin/master..HEAD -- examples/ skills/ .agents/ .claude/ .github/ .hermes/` is empty.
- All 24 `license:` frontmatter entries under `.agents/`, `.claude/`, `.github/`, `.hermes/` remain intact.

## Actual

- `README.md` line 115 adds `## License` followed by: `This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.`
- `test -f LICENSE` succeeded.
- `git diff origin/master..HEAD -- examples/ skills/ .agents/ .claude/ .github/ .hermes/` produced 0 bytes.
- `rg -n '^license:' .agents/ .claude/ .github/ .hermes/ | wc -l` returned `24`.

## Verdict

PASS. The `README.md` License section is accurate, English-consistent, properly linked to `LICENSE`, and introduces zero diff in out-of-scope directories or bundled OpenSpec skills.
