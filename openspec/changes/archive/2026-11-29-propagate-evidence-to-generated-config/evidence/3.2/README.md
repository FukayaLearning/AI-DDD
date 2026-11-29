# Evidence: Task 3.2

Task: 3.2 [verify] — add tests asserting generated `config.yaml` and `AGENTS.md` carry the evidence convention
Commit: db452aa (task commit for 3.2; evidence committed with the task)
Files:
- `tests/cli.test.mjs` (new block: generated config and AGENTS.md carry verification evidence convention)
- `src/installer.js` (`buildOpenSpecConfig`, `buildAgentsMd` under test)
Result: PASS

## Command

```sh
sh openspec/changes/propagate-evidence-to-generated-config/evidence/3.2/check.sh
```

## Outcome

- `node tests/cli.test.mjs` → all blocks PASS, including `PASS: generated config and AGENTS.md carry verification evidence convention`
- `node scripts/check-drift.mjs` → `PASS: Zero drift across 4 examples`
- Final line: `EXIT_CODE=0` (see `result.txt`)

## Negative check (performed during implementation)

Restoring `src/installer.js` to its pre-task-1.1 state made the new block fail at
`assert.match(configText, /\[verify\]/)` (`AssertionError: config rules must mention [verify]`),
confirming the test detects the missing evidence convention.
