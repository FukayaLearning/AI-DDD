# Review: Task 1.3

## Scope

- Target files: `docs/glossary.md`, `docs/glossary.ja.md`
- Reference: GitHub Issue #5 (`ISS-0005-CHORE`) decisions 1〜3, `docs/issue-rules.md`, `openspec/specs/localization/spec.md`

## Viewpoints

1. **Scope decision C**: meta terms + DDD tactical terms + tool/agent names, sectioned, domain proper nouns excluded.
2. **Boundary decision A**: the glossary does not define Bounded Context domain terms; the UL is the single source of truth.
3. **Minimum content**: USDM and the four layers (Request, Issue, Requirement Specification, Design) are present.
4. **Bilingual structure**: the Japanese file has the same `Term ID` set as the English master and a valid translation header.

## Expected

- `docs/glossary.md` has the sections `Platform Meta Terms`, `DDD Strategic Terms`, `DDD Tactical Terms`, and `Tools and Agents`.
- Every term table uses `Term ID` as the first header column.
- No domain proper noun (such as `Order`, `Money`, `OrderLine`) is defined as a glossary term.
- Domain terms are referenced through links to `examples/*/docs/domain/ubiquitous-language.md`.
- `USDM`, `Request`, `Issue`, `Requirement Specification`, and `Design` exist as term IDs.
- `docs/glossary.ja.md` has the same term IDs and starts with `ai-ddd-translation: source=glossary.md ... locale=ja`.

## Actual

- The four required sections exist, plus the `Two vocabulary layers` section.
- Four `Term ID` tables exist (Platform Meta Terms, DDD Strategic Terms, DDD Tactical Terms, Tools and Agents).
- The required five term IDs are present.
- The glossary defines platform, DDD, and tool terms only. Example ULs are referenced as links, not copied as term definitions.
- The relative links to `docs/issue-rules.md`, `openspec/specs/change-evidence/spec.md`, and the four example ULs resolve to existing files.
- The English and Japanese `Term ID` sets are identical; the Japanese file starts with the stamped translation header (`source=glossary.md`, `locale=ja`).

## Verdict

PASS. The glossary matches decisions C and A, keeps the 2-layer boundary explicit, and covers the required minimum terms. Semantic validity of each definition remains subject to human review at the archive PR.
