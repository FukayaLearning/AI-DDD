## Summary

<!-- Briefly describe what this PR changes and why. -->

## Related Issue

- `ISS-<NNNN>-<TYPE>` / #<N>

## Review Notes

- Generated files (`docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, `examples/*/docs/traceability/matrix.md`) are collapsed via `.gitattributes` (`linguist-generated=true`). Review the source files and rely on CI regeneration checks for generated outputs.
- Translation files (`*.ja.md`, `openspec/specs/**/spec.*.md`) remain visible so reviewers can inspect translation meaning.

## Verification

- [ ] `node bin/ai-ddd.js roadmap --check --target . --base origin/master`
- [ ] `node bin/ai-ddd.js glossary --check --target .`
- [ ] `node bin/ai-ddd.js verify --target .`
- [ ] `npm test`
- [ ] `npm run verify:examples`
