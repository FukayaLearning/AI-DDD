import assert from "node:assert/strict";
import {
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_LINES,
  evaluatePrScope,
  extractChangesFromPaths,
  parseNumstat,
} from "../src/pr-scope.js";

// 1. Extracts distinct active and archived changes
{
  const changes = extractChangesFromPaths([
    "src/foo.js",
    "openspec/changes/alpha/proposal.md",
    "openspec/changes/alpha/tasks.md",
    "openspec/changes/archive/2026-12-01-beta/proposal.md",
  ]);
  assert.deepEqual(changes, ["alpha", "archive/2026-12-01-beta"]);
}

// 2. Parses git diff --numstat output and skips binary '-' counts
{
  const stats = parseNumstat("10\t2\tsrc/a.js\n-\t-\tassets/logo.png\n5\t3\tsrc/b.js\n");
  assert.equal(stats.files, 3);
  assert.equal(stats.addedLines, 15);
  assert.equal(stats.deletedLines, 5);
  assert.equal(stats.totalLines, 20);
}

// 3. Rejects multiple changes without exception label + reason
{
  const res = evaluatePrScope({
    files: 4,
    addedLines: 40,
    deletedLines: 10,
    changes: ["alpha", "beta"],
  });
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("[Multiple Changes]")));

  // Label alone without reason still fails
  const noReason = evaluatePrScope({
    changes: ["alpha", "beta"],
    allowMultiple: true,
    exceptionReason: "   ",
  });
  assert.equal(noReason.ok, false);

  // Label + reason passes with warning
  const allowed = evaluatePrScope({
    changes: ["alpha", "beta"],
    allowMultiple: true,
    exceptionReason: "Coupled migration",
  });
  assert.equal(allowed.ok, true);
  assert.ok(allowed.warnings.some((w) => w.includes("[Multiple Changes Exception]")));
}

// 4. Warns when file or line count exceeds default thresholds (50 / 2000)
{
  assert.equal(DEFAULT_MAX_FILES, 50);
  assert.equal(DEFAULT_MAX_LINES, 2000);
  const res = evaluatePrScope({
    files: 51,
    addedLines: 1500,
    deletedLines: 600,
    changes: ["alpha"],
  });
  assert.equal(res.ok, true);
  assert.equal(res.warnings.filter((w) => w.includes("[PR Size Warning]")).length, 2);
}

console.log("PASS: PR scope and size check tests");
