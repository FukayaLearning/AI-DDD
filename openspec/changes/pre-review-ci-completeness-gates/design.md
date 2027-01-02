# Design

## Context
See [proposal.md](./proposal.md) and `ISS-0019-FEATURE`. Reuses `slugifyHeading` and `parseHeadingAnchors` from `src/glossary.js`, `verifyEvidence` from `src/evidence.js`, and `analyzeTraceability` / `renderTraceabilityMatrix` from `src/tracer.js`.

## Decisions
1. **`src/docs-links.js`**: Scans `README*.md`, `AGENTS*.md`, `CLAUDE*.md`, `docs/**/*.md`, `openspec/specs/**/*.md`, and `examples/{typescript,python,go,rust}/**/*.md` (skipping `node_modules`, `target`, `.venv`, `.git`, `archive`, `dist`). Tracks line numbers while masking fenced code blocks (preserving newlines) and inline code spans. Ignores external URLs (`scheme:`), anchor-only self links validated against file headings, and placeholder paths containing `<` or `>`. Reports `[Broken Doc Link] <rel>:<line>: ...` and `[Broken Doc Anchor] <rel>:<line>: ...`.
2. **`checkAgentsClaudeSync(targetDir)`**: Compares `AGENTS.md` and `CLAUDE.md` line-by-line (and `AGENTS.ja.md` / `CLAUDE.ja.md` skipping line 1 translation header). Emits `[Agent Doc Drift] <file>:<line>` on mismatch.
3. **`--profile <ddd|docs>`**: Added to `ai-ddd verify` and `verifyProject(targetDir, { profile })`, validating values against `ddd` / `docs`.
4. **Zero-change skip in `verifyEvidence`**: Computes `skipped: changeDirs.length === 0 && !options.change` and logs `SKIP: No active OpenSpec changes found`.
5. **Traceability matrix freshness**: Exports `renderTraceabilityMatrix` (or reuses existing formatter) in `src/tracer.js` and compares against existing `docs/traceability/matrix.md` inside `verifyProject` (`ddd` profile).
