import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadProjectConfig } from "../src/config.js";
import {
  checkKillSwitch,
  checkLoopRuns,
  evaluateExitCriteria,
  evaluateLoopGuard,
  formatPrSummary,
  generateLoopReport,
  getMergeAuthority,
  initLoopRun,
  planRollback,
  recordCheckpoint,
  recordReviewCycle,
  setKillSwitch,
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

// 5. loop config defaults and validation
{
  const dir = makeTempDir();
  try {
    fs.writeFileSync(path.join(dir, "ai-ddd.config.json"), JSON.stringify({ schemaVersion: 2 }));
    const defaults = loadProjectConfig(dir);
    assert.equal(defaults.error, null);
    assert.deepEqual(defaults.config.loop.budgets, {
      maxChanges: 20,
      maxIterations: 50,
      maxRetriesPerChange: 3,
    });

    fs.writeFileSync(
      path.join(dir, "ai-ddd.config.json"),
      JSON.stringify({ schemaVersion: 2, loop: { budgets: { maxIterations: 0 } } })
    );
    const bad = loadProjectConfig(dir);
    assert.equal(bad.config, null);
    assert.match(bad.error, /maxIterations/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. evaluateExitCriteria and getMergeAuthority (ISS-0057#4 single source of truth)
{
  const blocked = evaluateExitCriteria({
    deterministicPassed: true,
    blockingFindings: 1,
    reportComplete: true,
  });
  assert.equal(blocked.canExit, false);
  assert.ok(blocked.reasons.some((r) => r.includes("blocking")));

  const ok = evaluateExitCriteria({
    deterministicPassed: true,
    blockingFindings: 0,
    reportComplete: true,
  });
  assert.equal(ok.canExit, true);

  assert.equal(getMergeAuthority({ mode: "HITL", targetBranch: "feat/a" }).authority, "human");
  assert.equal(getMergeAuthority({ mode: "HOTL", targetBranch: "epic/foo" }).authority, "ai");
  assert.equal(getMergeAuthority({ mode: "HOTL", targetBranch: "release/v1" }).authority, "human");
  assert.equal(getMergeAuthority({ mode: "HOTL", targetBranch: "master" }).authority, "human");
  assert.equal(
    getMergeAuthority({
      mode: "HOOTL",
      targetBranch: "master",
      config: { git: { baseBranch: "master", hootlMergePolicy: { enabled: false, requireStrictCi: true } } },
    }).canAutoMerge,
    false
  );
  assert.equal(
    getMergeAuthority({
      mode: "HOOTL",
      targetBranch: "master",
      config: { git: { baseBranch: "master", hootlMergePolicy: { enabled: true, requireStrictCi: true } } },
    }).canAutoMerge,
    true
  );
}

// 7. kill switch, guard budgets/retry cap, review-cycle, rollback plan/audit/execute, and report sections
{
  const dir = makeTempDir();
  try {
    execFileSync("git", ["init", "-q"], { cwd: dir });
    execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: dir });
    execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });
    fs.writeFileSync(path.join(dir, "a.txt"), "one\n");
    execFileSync("git", ["add", "a.txt"], { cwd: dir });
    execFileSync("git", ["commit", "-q", "-m", "initial"], { cwd: dir });
    fs.writeFileSync(path.join(dir, "a.txt"), "two\n");
    execFileSync("git", ["add", "a.txt"], { cwd: dir });
    execFileSync("git", ["commit", "-q", "-m", "second"], { cwd: dir });
    const badSha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();

    fs.writeFileSync(
      path.join(dir, "ai-ddd.config.json"),
      JSON.stringify({
        schemaVersion: 2,
        loop: {
          budgets: { maxChanges: 2, maxIterations: 4, maxRetriesPerChange: 2 },
          killSwitchFile: ".ai-ddd/loop-pause",
          killSwitchEnv: "AI_DDD_LOOP_PAUSE",
        },
      })
    );

    initLoopRun({ targetDir: dir, runId: "wf-run", mode: "HOOTL", reviewUnit: "goal-wf" });
    assert.equal(evaluateLoopGuard({ targetDir: dir, runId: "wf-run", change: "c1", env: {} }).allowed, true);

    // Env kill switch blocks
    assert.equal(checkKillSwitch({ targetDir: dir, env: { AI_DDD_LOOP_PAUSE: "1" } }).paused, true);
    assert.equal(
      evaluateLoopGuard({ targetDir: dir, runId: "wf-run", change: "c1", env: { AI_DDD_LOOP_PAUSE: "true" } }).allowed,
      false
    );

    // CLI pause / guard / resume
    assert.equal(runCli(["loop", "pause", "--target", dir, "--reason", "Maintenance"]).status, 0);
    assert.equal(runCli(["loop", "guard", "--target", dir, "--run-id", "wf-run"]).status, 1);
    assert.equal(runCli(["loop", "resume", "--target", dir]).status, 0);
    assert.equal(runCli(["loop", "guard", "--target", dir, "--run-id", "wf-run"]).status, 0);

    // Record retry cycles via CLI until retry cap triggers
    assert.equal(
      runCli(["loop", "review-cycle", "--target", dir, "--run-id", "wf-run", "--change", "c1", "--blocking", "1", "--note", "fix lint"]).status,
      0
    );
    recordReviewCycle({
      targetDir: dir,
      runId: "wf-run",
      change: "c1",
      blockingFindings: 1,
      resolvedFindings: 1,
      deterministicPassed: false,
      outcome: "retry",
    });
    const capped = evaluateLoopGuard({ targetDir: dir, runId: "wf-run", change: "c1", env: {} });
    assert.equal(capped.allowed, false);
    assert.ok(capped.reasons.some((r) => r.includes("Retry cap")));

    // Plan rollback + audit log + execute
    const planned = planRollback({
      targetDir: dir,
      runId: "wf-run",
      commitSha: badSha,
      reason: "Regression",
      execute: false,
    });
    assert.equal(planned.entry.executed, false);
    assert.ok(fs.existsSync(planned.auditPath));

    const execRes = runCli([
      "loop", "rollback", "--target", dir, "--run-id", "wf-run", "--commit", badSha, "--reason", "Revert bad commit", "--execute", "--json",
    ]);
    assert.equal(execRes.status, 0, execRes.stderr);
    assert.equal(fs.readFileSync(path.join(dir, "a.txt"), "utf8"), "one\n");

    const rep = generateLoopReport({ targetDir: dir, runId: "wf-run", write: true });
    for (const heading of ["## AI Review Cycles", "## Budget Usage", "## Rollbacks"]) {
      assert.ok(rep.markdown.includes(heading), `Missing ${heading}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 8. CLI loop sub-issue-check and roadmap --flow
{
  const dir = makeTempDir();
  try {
    const issuesDir = path.join(dir, "docs", "issues");
    fs.mkdirSync(issuesDir, { recursive: true });
    fs.writeFileSync(
      path.join(issuesDir, "ISS-0001-FEATURE.md"),
      "---\nid: ISS-0001-FEATURE\nstatus: ready\ncategory: TOOL\nagreed: 2027-01-01\nchange:\nsource: https://example.com/1\ntitle: Parent Goal\ntitle_ja: 親ゴール\n---\n# ISS-0001-FEATURE\n"
    );
    fs.writeFileSync(
      path.join(issuesDir, "ISS-0002-HOTFIX.md"),
      "---\nid: ISS-0002-HOTFIX\nstatus: ready\ncategory: BUG\nagreed:\norigin: ai-sub-issue\nparent: ISS-0001-FEATURE\ndelegated_at: 2027-01-02\nchange:\nsource: https://example.com/2\ntitle: Fix timeout retry handling\ntitle_ja: タイムアウトリトライ修正\n---\n# ISS-0002-HOTFIX\n"
    );
    initLoopRun({ targetDir: dir, runId: "sub-run", mode: "HOOTL", reviewUnit: "ISS-0001-FEATURE" });

    const okRes = runCli([
      "loop", "sub-issue-check", "--target", dir, "--run-id", "sub-run",
      "--parent", "ISS-0001-FEATURE", "--title", "Add telemetry metrics export", "--json",
    ]);
    assert.equal(okRes.status, 0, okRes.stderr);
    assert.equal(JSON.parse(okRes.stdout).allowed, true);

    const dupRes = runCli([
      "loop", "sub-issue-check", "--target", dir, "--run-id", "sub-run",
      "--parent", "ISS-0001-FEATURE", "--title", "Fix timeout retry handling bug", "--json",
    ]);
    assert.equal(dupRes.status, 1);
    assert.equal(JSON.parse(dupRes.stdout).duplicateOf, "ISS-0002-HOTFIX");

    const flowRes = runCli(["roadmap", "--flow", "--target", dir, "--run-id", "sub-run", "--json"]);
    assert.equal(flowRes.status, 0, flowRes.stderr);
    const flow = JSON.parse(flowRes.stdout);
    assert.equal(flow.byOrigin.human.total, 1);
    assert.equal(flow.byOrigin["ai-sub-issue"].total, 1);
    assert.equal(flow.loop.runId, "sub-run");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: loop state, checkpoint, report, and CLI tests");
