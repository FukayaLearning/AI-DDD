# Design

## Approach

1. **`src/reviews.js`**:
   - Add `locateChangeDir(root, change)` checking `openspec/changes/<change>` then `openspec/changes/archive/*-<change>` (exact or `*-<change>` suffix).
   - Add `generateReviewGuide({ targetDir = ".", change, base = null, write = true })`:
     - Parses `Issue:` line from `proposal.md` via `findProposalIssueLine`.
     - Walks `specs/**/spec.md` for `### Requirement:` and `#### Scenario:` headings.
     - Collects REQ-to-file mappings from `docs/traceability/matrix.md` (when present) and optional changed files from `git diff --name-only <base>...HEAD` (when `base` is given inside Git).
     - Checks whether `evidence/index.md` exists inside the located change dir; emits a relative Markdown link only when the file exists, otherwise uses an inline code span so `checkDocsLinks` stays clean.
     - Emits sections: Metadata, Recommended Reading Order, Requirements & Scenarios, Requirement-to-File Mapping, Verification Evidence, Review Checkpoints (`CI-Delegated Mechanical Checks` and `Human-Focused Review Checklist`), Collapsed Generated Artifacts Note, and Compact PR Body Summary.
     - Writes `docs/reviews/<change>/guide.md` when `write: true`.
2. **`src/cli.js`**:
   - Add top-level `argv[0] === "review" && (argv.includes("--help") || argv.includes("-h"))` check calling `printReviewHelp()`.
   - Support `--write` (when `sub === "" && flags.write && flags.change`) and `sub === "guide"` inside `command === "review"`.
3. **`.github/pull_request_template.md`**:
   - Update existing lowercase template file in place (GitHub matches case-insensitively; do not create a duplicate `PULL_REQUEST_TEMPLATE.md`).
