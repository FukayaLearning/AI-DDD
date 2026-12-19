# Review: Task 4.3

## Scope

- Target: GitHub Issue #27 and `docs/issues/ISS-0027-CHORE.md`
- Reference: `docs/issue-rules.md` §2 (GitHub Issue / pre-issue synchronization)

## Viewpoints

1. **Title**: GitHub Issue title is `ISS-<NNNN>-<TYPE>: <title_ja>`.
2. **Body**: GitHub Issue body matches the pre-issue body after front-matter.
3. **Parameter**: the decided parameter (`適用範囲`, option A) is recorded as `[x]` in both.

## Expected

- GitHub title: `ISS-0027-CHORE: 課題の「未決」セクションを「パラメーター」に改名する`.
- GitHub body: same content as the pre-issue body, including `## パラメーター` with the decided parameter.
- No comment-only synchronization.

## Actual

- `gh issue view 27 --json title,body` returns the expected title.
- The body was updated from the pre-issue and contains the same requirements, issues, expected outcome, parameter section, and source.
- The decided parameter is `[x]` in both the pre-issue and the GitHub body.

## Verdict

PASS. GitHub Issue #27 is synchronized with the pre-issue, and the parameter decision is visible in both.
