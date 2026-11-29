# Evidence: Task 2.3

Task: 2.3 [verify] — add a test asserting generated `config.yaml` `rules.tasks` parses as a string array
Commit: c0818ac (task commit for 2.3; evidence committed with the task)
Files:
- `tests/cli.test.mjs` (new block: generated config rules are quoted and parsed as string arrays)
- `src/installer.js` (yamlString/yamlList helpers under test)
- `scripts/check-drift.mjs` (unquoted rule scalar detection)
Result: PASS

## Command

```sh
sh openspec/changes/quote-generated-config-rules/evidence/2.3/check.sh
```

## Outcome

- `node tests/cli.test.mjs` → all blocks PASS, including `PASS: generated config rules are quoted and parsed as string arrays`
- `node scripts/check-drift.mjs` → `PASS: Zero drift across 4 examples`
- Final line: `EXIT_CODE=0` (see `result.txt`)

## Negative check (performed during implementation)

Restoring the pre-fix `src/installer.js` made `tests/cli.test.mjs` fail at the new block
(`assert.match(line, /^\s+- "/)`), confirming the test detects the unquoted-scalar regression.
