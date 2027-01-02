import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkLoopRuns,
  formatPrSummary,
  generateLoopReport,
  initLoopRun,
  recordCheckpoint,
  validateLoopState,
} from "../src/loop.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function makeTempDir(prefix = "ai-ddd-loop-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runCli(args, cwd = ROOT) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
  });
}

// 1. initLoopRun creates valid state.json and rejects invalid mode or runId
{
  const dir = makeTempDir();
  try {
    const res = initLoopRun({
      targetDir: dir,
      runId: "epic-demo",
      mode: "HOTL",
      reviewUnit: "epic/demo",
      branch: "epic/demo",
      baseBranch: "master",
      now: "2027-01-01T00:00:00.000Z",
    });
    assert.equal(res.ok, true);
    assert.equal(res.state.status, "active");
    assert.equal(res.state.mode, "HOTL");
    assert.equal(res.state.reviewUnit, "epic/demo");
    assert.deepEqual(res.state.changes, []);
    assert.deepEqual(res.state.provisionalTodos, []);
    assert.deepEqual(res.state.risks, []);
    assert.deepEqual(res.state.checkpoints, []);
    assert.deepEqual(validateLoopState(res.state), []);
    assert.ok(fs.existsSync(path.join(dir, "docs", "loops", "epic-demo", "state.json")));

    // Duplicate without force fails
    assert.throws(
      () => initLoopRun({ targetDir: dir, runId: "epic-demo", mode: "HOTL", reviewUnit: "epic/demo" }),
      /already exists/
    );
    // Invalid mode fails
    assert.throws(
      () => initLoopRun({ targetDir: dir, runId: "bad-mode", mode: "AUTO", reviewUnit: "epic/demo" }),
      /Invalid --mode/
    );
    // Invalid runId fails
    assert.throws(
      () => initLoopRun({ targetDir: dir, runId: "Bad_ID", mode: "HITL", reviewUnit: "issue-1" }),
      /Invalid --run-id/
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 2. recordCheckpoint updates changes, TODOs, risks, issueFlow, and checkpoints
{
  const dir = makeTempDir();
  try {
    initLoopRun({
      targetDir: dir,
      runId: "release-v1",
      mode: "HOTL",
      reviewUnit: "release/v1",
      now: "2027-01-01T00:00:00.000Z",
    });
    const cp = recordCheckpoint({
      targetDir: dir,
      runId: "release-v1",
      change: "alpha-change",
      issueId: "ISS-0010-FEATURE",
      status: "completed",
      specDiffSummary: "Added alpha capability",
      behaviorSummary: "Supports alpha command",
      evidencePath: "openspec/changes/alpha-change/evidence/2.1/README.md",
      todo: {
        id: "TODO-1",
        summary: "Confirm default timeout",
        configKey: "ALPHA_TIMEOUT_MS",
        trigger: "Batch review",
      },
      risk: {
        id: "RISK-1",
        severity: "high",
        summary: "Branch protection pending",
        mitigation: "Enable solo protection on GitHub",
      },
      note: "Completed alpha",
      now: "2027-01-01T01:00:00.000Z",
    });
    assert.equal(cp.state.changes.length, 1);
    assert.equal(cp.state.provisionalTodos.length, 1);
    assert.equal(cp.state.risks.length, 1);
    assert.equal(cp.state.checkpoints.length, 1);
    assert.equal(cp.state.issueFlow.completed, 1);
    assert.equal(cp.state.issueFlow.exceptions, 1);

    // Report contains all required sections and PR labels
    const rep = generateLoopReport({ targetDir: dir, runId: "release-v1", write: true });
    assert.equal(rep.ok, true);
    assert.ok(fs.existsSync(rep.reportPath));
    for (const expected of [
      "Mode: HOTL",
      "Review-Unit: release/v1",
      "## Included Changes",
      "## Provisional Decisions & TODOs",
      "## Verification Evidence",
      "## Issue-Flow Summary",
      "## Open Risks & Human Actions",
      "## Checkpoints",
      "## PR Body Summary",
      "ALPHA_TIMEOUT_MS",
      "ISS-0010-FEATURE",
    ]) {
      assert.ok(rep.markdown.includes(expected), `Missing '${expected}' in report`);
    }
    const pr = formatPrSummary({ state: cp.state });
    assert.match(pr, /^Mode: HOTL/m);
    assert.match(pr, /^Review-Unit: release\/v1/m);

    const check = checkLoopRuns({ targetDir: dir });
    assert.equal(check.ok, true);
    assert.equal(check.skipped, false);
    assert.equal(check.runs.length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. checkLoopRuns skips empty dirs / handoff-only dirs and flags malformed state or missing review report
{
  const dir = makeTempDir();
  try {
    // No docs/loops dir
    const empty = checkLoopRuns({ targetDir: dir });
    assert.equal(empty.ok, true);
    assert.equal(empty.skipped, true);

    // Directory with HANDOFF.md only (no state.json) is ignored
    const handoffDir = path.join(dir, "docs", "loops", "pre-init");
    fs.mkdirSync(handoffDir, { recursive: true });
    fs.writeFileSync(path.join(handoffDir, "HANDOFF.md"), "# Handoff\n", "utf8");
    const handoffOnly = checkLoopRuns({ targetDir: dir });
    assert.equal(handoffOnly.ok, true);
    assert.equal(handoffOnly.skipped, true);

    // Malformed state.json fails
    const badDir = path.join(dir, "docs", "loops", "broken");
    fs.mkdirSync(badDir, { recursive: true });
    fs.writeFileSync(path.join(badDir, "state.json"), JSON.stringify({ runId: "broken" }), "utf8");
    const broken = checkLoopRuns({ targetDir: dir });
    assert.equal(broken.ok, false);
    assert.ok(broken.errors.some((e) => e.includes("Missing required field")));

    // Review status without report.md fails
    fs.rmSync(badDir, { recursive: true, force: true });
    initLoopRun({ targetDir: dir, runId: "done-run", mode: "HOOTL", reviewUnit: "goal-1" });
    recordCheckpoint({ targetDir: dir, runId: "done-run", runStatus: "review", note: "done" });
    const missingRep = checkLoopRuns({ targetDir: dir });
    assert.equal(missingRep.ok, false);
    assert.ok(missingRep.errors.some((e) => e.includes("[Missing Loop Report]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. CLI end-to-end: loop init, checkpoint, report, check, --json, and invalid mode
{
  const dir = makeTempDir();
  try {
    const helpRes = runCli(["loop", "--help"]);
    assert.equal(helpRes.status, 0);
    assert.match(helpRes.stdout, /ai-ddd loop init/);

    const badRes = runCli(["loop", "init", "--target", dir, "--run-id", "x", "--mode", "BAD", "--unit", "u"]);
    assert.equal(badRes.status, 1);

    const initRes = runCli([
      "loop", "init",
      "--target", dir,
      "--run-id", "cli-run",
      "--mode", "HOTL",
      "--unit", "epic/cli-run",
      "--json",
    ]);
    assert.equal(initRes.status, 0, initRes.stderr);
    const initJson = JSON.parse(initRes.stdout);
    assert.equal(initJson.ok, true);
    assert.equal(initJson.state.mode, "HOTL");

    const cpRes = runCli([
      "loop", "checkpoint",
      "--target", dir,
      "--run-id", "cli-run",
      "--change", "c1",
      "--issue", "ISS-0056-FEATURE",
      "--status", "completed",
      "--todo", "T1|Confirm copy|APP_COPY|Release",
      "--risk", "R1|low|Minor note|Watch",
      "--note", "Checkpoint via CLI",
      "--json",
    ]);
    assert.equal(cpRes.status, 0, cpRes.stderr);
    const cpJson = JSON.parse(cpRes.stdout);
    assert.equal(cpJson.state.provisionalTodos[0].configKey, "APP_COPY");

    const repRes = runCli(["loop", "report", "--target", dir, "--run-id", "cli-run", "--pr-summary"]);
    assert.equal(repRes.status, 0, repRes.stderr);
    assert.match(repRes.stdout, /Mode: HOTL/);
    assert.match(repRes.stdout, /Review-Unit: epic\/cli-run/);

    const checkRes = runCli(["loop", "--check", "--target", dir, "--json"]);
    assert.equal(checkRes.status, 0, checkRes.stderr);
    const checkJson = JSON.parse(checkRes.stdout);
    assert.equal(checkJson.ok, true);
    assert.equal(checkJson.runs.length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: loop state, checkpoint, report, and CLI tests");
