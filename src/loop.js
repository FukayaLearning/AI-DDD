import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_BASE_BRANCH,
  DEFAULT_BATCH_BRANCH_PATTERNS,
  DEFAULT_HOOTL_MERGE_POLICY,
  DEFAULT_INTEGRATION_BRANCH,
  DEFAULT_LOOP_CONFIG,
  loadProjectConfig,
} from "./config.js";
import { matchesBranchPattern } from "./pr-scope.js";

export const VALID_MODES = ["HITL", "HOTL", "HOOTL"];
export const VALID_RUN_STATUSES = ["active", "review", "completed", "paused", "escalated"];
export const VALID_CHANGE_STATUSES = [
  "pending",
  "proposed",
  "in_progress",
  "review",
  "completed",
  "blocked",
];
export const RUN_ID_RE = /^[a-z0-9][a-z0-9-]*$/;

const MODE_SET = new Set(VALID_MODES);
const RUN_STATUS_SET = new Set(VALID_RUN_STATUSES);
const CHANGE_STATUS_SET = new Set(VALID_CHANGE_STATUSES);

const REQUIRED_STATE_FIELDS = [
  "schemaVersion",
  "runId",
  "mode",
  "reviewUnit",
  "branch",
  "baseBranch",
  "status",
  "createdAt",
  "updatedAt",
  "changes",
  "provisionalTodos",
  "risks",
  "issueFlow",
  "checkpoints",
];

function getLoopsDir(targetDir = ".") {
  return path.join(path.resolve(targetDir), "docs", "loops");
}

function getRunDir(targetDir, runId) {
  return path.join(getLoopsDir(targetDir), runId);
}

function getStatePath(targetDir, runId) {
  return path.join(getRunDir(targetDir, runId), "state.json");
}

function getReportPath(targetDir, runId) {
  return path.join(getRunDir(targetDir, runId), "report.md");
}

function assertValidRunId(runId) {
  if (typeof runId !== "string" || !RUN_ID_RE.test(runId)) {
    throw new Error(
      `Invalid --run-id '${runId}': expected kebab-case matching ${RUN_ID_RE.source}`
    );
  }
}

function assertValidMode(mode) {
  if (typeof mode !== "string" || !MODE_SET.has(mode)) {
    throw new Error(
      `Invalid --mode '${mode}': expected one of ${VALID_MODES.join(", ")}`
    );
  }
}

function readStateFile(statePath) {
  let raw;
  try {
    raw = fs.readFileSync(statePath, "utf8");
  } catch (err) {
    throw new Error(`Unable to read loop state at ${statePath}: ${err.message}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON in loop state ${statePath}: ${err.message}`);
  }
  return parsed;
}

function writeStateFile(statePath, state) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

export function validateLoopState(state) {
  const errors = [];
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    return ["Loop state must be a JSON object"];
  }
  for (const field of REQUIRED_STATE_FIELDS) {
    if (!(field in state)) {
      errors.push(`Missing required field '${field}'`);
    }
  }
  if ("runId" in state && (typeof state.runId !== "string" || !RUN_ID_RE.test(state.runId))) {
    errors.push(`Invalid 'runId': '${state.runId}'`);
  }
  if ("mode" in state && !MODE_SET.has(state.mode)) {
    errors.push(`Invalid 'mode': '${state.mode}' (expected ${VALID_MODES.join(", ")})`);
  }
  if ("status" in state && !RUN_STATUS_SET.has(state.status)) {
    errors.push(
      `Invalid 'status': '${state.status}' (expected ${VALID_RUN_STATUSES.join(", ")})`
    );
  }
  if ("reviewUnit" in state && (typeof state.reviewUnit !== "string" || !state.reviewUnit.trim())) {
    errors.push("Field 'reviewUnit' must be a non-empty string");
  }
  if ("branch" in state && (typeof state.branch !== "string" || !state.branch.trim())) {
    errors.push("Field 'branch' must be a non-empty string");
  }
  if ("baseBranch" in state && (typeof state.baseBranch !== "string" || !state.baseBranch.trim())) {
    errors.push("Field 'baseBranch' must be a non-empty string");
  }
  for (const arrField of ["changes", "provisionalTodos", "risks", "checkpoints"]) {
    if (arrField in state && !Array.isArray(state[arrField])) {
      errors.push(`Field '${arrField}' must be an array`);
    }
  }
  if ("issueFlow" in state) {
    if (!state.issueFlow || typeof state.issueFlow !== "object" || Array.isArray(state.issueFlow)) {
      errors.push("Field 'issueFlow' must be an object");
    } else {
      for (const k of ["created", "active", "completed", "blocked", "exceptions"]) {
        if (typeof state.issueFlow[k] !== "number" || !Number.isFinite(state.issueFlow[k])) {
          errors.push(`Field 'issueFlow.${k}' must be a finite number`);
        }
      }
    }
  }
  if (Array.isArray(state.changes)) {
    for (let i = 0; i < state.changes.length; i++) {
      const ch = state.changes[i];
      if (!ch || typeof ch !== "object" || typeof ch.name !== "string" || !ch.name.trim()) {
        errors.push(`changes[${i}] must have a non-empty 'name'`);
      } else if (ch.status && !CHANGE_STATUS_SET.has(ch.status)) {
        errors.push(
          `changes[${i}].status '${ch.status}' is invalid (expected ${VALID_CHANGE_STATUSES.join(", ")})`
        );
      }
    }
  }
  return errors;
}

export function initLoopRun({
  targetDir = ".",
  runId,
  mode,
  reviewUnit,
  branch,
  baseBranch = "master",
  now = new Date().toISOString(),
  force = false,
} = {}) {
  assertValidRunId(runId);
  assertValidMode(mode);
  const unit = String(reviewUnit || "").trim();
  if (!unit) {
    throw new Error("Missing required --unit <review-unit>");
  }
  const resolvedBranch = String(branch || unit).trim();
  const resolvedBase = String(baseBranch || "master").trim();
  const statePath = getStatePath(targetDir, runId);

  if (fs.existsSync(statePath) && !force) {
    throw new Error(
      `Loop run '${runId}' already exists at ${statePath} (pass --force to overwrite)`
    );
  }

  const state = {
    schemaVersion: 1,
    runId,
    mode,
    reviewUnit: unit,
    branch: resolvedBranch,
    baseBranch: resolvedBase,
    status: "active",
    createdAt: now,
    updatedAt: now,
    changes: [],
    provisionalTodos: [],
    risks: [],
    issueFlow: {
      created: 0,
      active: 0,
      completed: 0,
      blocked: 0,
      exceptions: 0,
    },
    checkpoints: [],
  };

  writeStateFile(statePath, state);
  return { ok: true, statePath, state };
}

function recomputeIssueFlow(state) {
  const active = state.changes.filter((c) =>
    ["proposed", "in_progress", "review"].includes(c.status)
  ).length;
  const completed = state.changes.filter((c) => c.status === "completed").length;
  const blocked = state.changes.filter((c) => c.status === "blocked").length;
  state.issueFlow = {
    created: Math.max(state.issueFlow?.created ?? 0, state.changes.length),
    active,
    completed,
    blocked,
    exceptions: state.risks.filter((r) => r.severity === "high" || r.severity === "blocking").length,
  };
}

export function recordCheckpoint({
  targetDir = ".",
  runId,
  change,
  issueId = "",
  status,
  runStatus,
  note = "",
  specDiffSummary = "",
  behaviorSummary = "",
  evidencePath = "",
  todo,
  risk,
  now = new Date().toISOString(),
} = {}) {
  assertValidRunId(runId);
  const statePath = getStatePath(targetDir, runId);
  if (!fs.existsSync(statePath)) {
    throw new Error(`Loop run '${runId}' not found at ${statePath}`);
  }
  const state = readStateFile(statePath);
  const validationErrors = validateLoopState(state);
  if (validationErrors.length > 0) {
    throw new Error(`Invalid loop state '${runId}': ${validationErrors.join("; ")}`);
  }

  if (status !== undefined && status !== "") {
    if (!CHANGE_STATUS_SET.has(status)) {
      throw new Error(
        `Invalid --status '${status}': expected one of ${VALID_CHANGE_STATUSES.join(", ")}`
      );
    }
  }
  if (runStatus !== undefined && runStatus !== "") {
    if (!RUN_STATUS_SET.has(runStatus)) {
      throw new Error(
        `Invalid --run-status '${runStatus}': expected one of ${VALID_RUN_STATUSES.join(", ")}`
      );
    }
    state.status = runStatus;
  }

  const changeName = String(change || "").trim();
  const effectiveStatus = status || (changeName ? "in_progress" : state.status);

  if (changeName) {
    const existing = state.changes.find((c) => c.name === changeName);
    if (existing) {
      if (issueId) existing.issueId = issueId;
      if (status) existing.status = status;
      if (specDiffSummary) existing.specDiffSummary = specDiffSummary;
      if (behaviorSummary) existing.behaviorSummary = behaviorSummary;
      if (evidencePath) existing.evidencePath = evidencePath;
    } else {
      state.changes.push({
        name: changeName,
        issueId: issueId || "",
        status: status || "in_progress",
        specDiffSummary: specDiffSummary || "",
        behaviorSummary: behaviorSummary || "",
        evidencePath: evidencePath || "",
      });
    }
  }

  if (todo && typeof todo === "object" && todo.id) {
    const existingTodo = state.provisionalTodos.find((t) => t.id === todo.id);
    if (existingTodo) {
      Object.assign(existingTodo, todo);
    } else {
      state.provisionalTodos.push({
        id: todo.id,
        summary: todo.summary || "",
        configKey: todo.configKey || "",
        trigger: todo.trigger || "",
      });
    }
  }

  if (risk && typeof risk === "object" && risk.id) {
    const existingRisk = state.risks.find((r) => r.id === risk.id);
    if (existingRisk) {
      Object.assign(existingRisk, risk);
    } else {
      state.risks.push({
        id: risk.id,
        severity: risk.severity || "medium",
        summary: risk.summary || "",
        mitigation: risk.mitigation || "",
      });
    }
  }

  state.checkpoints.push({
    timestamp: now,
    change: changeName || "(run)",
    status: effectiveStatus,
    note: String(note || ""),
  });

  state.updatedAt = now;
  recomputeIssueFlow(state);
  writeStateFile(statePath, state);
  return { ok: true, statePath, state };
}

export function formatPrSummary({ state }) {
  const lines = [
    `Mode: ${state.mode}`,
    `Review-Unit: ${state.reviewUnit}`,
    "",
    `Run: \`${state.runId}\` (status: \`${state.status}\`)`,
    `Branch: \`${state.branch}\` -> \`${state.baseBranch}\``,
    `Changes: ${state.changes.length} total (${state.issueFlow.completed} completed, ${state.issueFlow.active} active, ${state.issueFlow.blocked} blocked)`,
    `Provisional TODOs: ${state.provisionalTodos.length} | Open Risks: ${state.risks.length}`,
  ];
  if (state.changes.length > 0) {
    lines.push("", "Included changes:");
    for (const ch of state.changes) {
      const issueLabel = ch.issueId ? `${ch.issueId} / ` : "";
      lines.push(`- ${issueLabel}\`${ch.name}\` (\`${ch.status}\`)`);
    }
  }
  lines.push("", `Full report: \`docs/loops/${state.runId}/report.md\``);
  return lines.join("\n");
}

function escapeCell(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim() || "-";
}

export function renderLoopReport(state) {
  const prSummary = formatPrSummary({ state });
  const lines = [
    `# Loop Report: ${state.runId}`,
    "",
    `Mode: ${state.mode}`,
    `Review-Unit: ${state.reviewUnit}`,
    "",
    `- **Run ID**: \`${state.runId}\``,
    `- **Status**: \`${state.status}\``,
    `- **Branch**: \`${state.branch}\``,
    `- **Base Branch**: \`${state.baseBranch}\``,
    `- **Created At**: \`${state.createdAt}\``,
    `- **Updated At**: \`${state.updatedAt}\``,
    "",
    "## Included Changes",
    "",
  ];

  if (state.changes.length === 0) {
    lines.push("_No changes recorded yet._");
  } else {
    lines.push(
      "| Change | Issue | Status | Spec Diff Summary | Behavior Summary | Evidence |",
      "| :--- | :--- | :--- | :--- | :--- | :--- |"
    );
    for (const ch of state.changes) {
      const ev = ch.evidencePath ? `[evidence](../../../${ch.evidencePath})` : "-";
      lines.push(
        `| \`${escapeCell(ch.name)}\` | ${escapeCell(ch.issueId)} | \`${escapeCell(ch.status)}\` | ${escapeCell(ch.specDiffSummary)} | ${escapeCell(ch.behaviorSummary)} | ${ev} |`
      );
    }
  }

  lines.push("", "## Provisional Decisions & TODOs", "");
  if (state.provisionalTodos.length === 0) {
    lines.push("_None recorded._");
  } else {
    lines.push(
      "| ID | Summary | Config Key | Trigger | Status |",
      "| :--- | :--- | :--- | :--- | :--- |"
    );
    for (const t of state.provisionalTodos) {
      const st = t.resolution || "open";
      lines.push(
        `| \`${escapeCell(t.id)}\` | ${escapeCell(t.summary)} | \`${escapeCell(t.configKey)}\` | ${escapeCell(t.trigger)} | \`${escapeCell(st)}\` |`
      );
    }
  }

  lines.push("", "## Verification Evidence", "");
  const evChanges = state.changes.filter((c) => c.evidencePath);
  if (evChanges.length === 0) {
    lines.push("_No verification evidence links recorded yet._");
  } else {
    for (const ch of evChanges) {
      lines.push(`- \`${ch.name}\`: [${ch.evidencePath}](../../../${ch.evidencePath})`);
    }
  }

  lines.push(
    "",
    "## Issue-Flow Summary",
    "",
    "| Created | Active | Completed | Blocked | Exceptions |",
    "| ---: | ---: | ---: | ---: | ---: |",
    `| ${state.issueFlow.created} | ${state.issueFlow.active} | ${state.issueFlow.completed} | ${state.issueFlow.blocked} | ${state.issueFlow.exceptions} |`,
    "",
    "## Open Risks & Human Actions",
    ""
  );

  if (state.risks.length === 0) {
    lines.push("_No open risks recorded._");
  } else {
    lines.push(
      "| ID | Severity | Summary | Mitigation / Human Action |",
      "| :--- | :--- | :--- | :--- |"
    );
    for (const r of state.risks) {
      lines.push(
        `| \`${escapeCell(r.id)}\` | \`${escapeCell(r.severity)}\` | ${escapeCell(r.summary)} | ${escapeCell(r.mitigation)} |`
      );
    }
  }

  lines.push("", "## Checkpoints", "");
  if (state.checkpoints.length === 0) {
    lines.push("_No checkpoints recorded._");
  } else {
    lines.push(
      "| Timestamp | Change | Status | Note |",
      "| :--- | :--- | :--- | :--- |"
    );
    for (const cp of state.checkpoints) {
      lines.push(
        `| \`${escapeCell(cp.timestamp)}\` | \`${escapeCell(cp.change)}\` | \`${escapeCell(cp.status)}\` | ${escapeCell(cp.note)} |`
      );
    }
  }

  lines.push("", "## AI Review Cycles", "");
  const reviewCycles = Array.isArray(state.reviewCycles) ? state.reviewCycles : [];
  if (reviewCycles.length === 0) {
    lines.push("_No AI review cycles recorded._");
  } else {
    lines.push(
      "| Iteration | Change | Reviewer | Blocking | Resolved | Deterministic | Outcome | Note |",
      "| ---: | :--- | :--- | ---: | ---: | :--- | :--- | :--- |"
    );
    for (const rc of reviewCycles) {
      lines.push(
        `| ${escapeCell(rc.iteration)} | \`${escapeCell(rc.change)}\` | \`${escapeCell(rc.reviewer)}\` | ${escapeCell(rc.blockingFindings)} | ${escapeCell(rc.resolvedFindings)} | ${rc.deterministicPassed ? "pass" : "fail"} | \`${escapeCell(rc.outcome)}\` | ${escapeCell(rc.note)} |`
      );
    }
  }

  lines.push(
    "",
    "## Budget Usage",
    "",
    "| Changes | Iterations | Review Cycles | Rollbacks |",
    "| ---: | ---: | ---: | ---: |",
    `| ${state.changes.length} | ${Number(state.iterations || 0)} | ${reviewCycles.length} | ${Array.isArray(state.rollbacks) ? state.rollbacks.length : 0} |`,
    "",
    "## Rollbacks",
    ""
  );
  const rollbacks = Array.isArray(state.rollbacks) ? state.rollbacks : [];
  if (rollbacks.length === 0) {
    lines.push("_No rollbacks recorded._");
  } else {
    lines.push(
      "| Timestamp | Commit | Command | Executed | Reason |",
      "| :--- | :--- | :--- | :--- | :--- |"
    );
    for (const rb of rollbacks) {
      lines.push(
        `| \`${escapeCell(rb.timestamp)}\` | \`${escapeCell(rb.commitSha)}\` | \`${escapeCell(rb.command)}\` | ${rb.executed ? "yes" : "plan-only"} | ${escapeCell(rb.reason)} |`
      );
    }
  }

  lines.push("", "## PR Body Summary", "", "```markdown", prSummary, "```", "");
  return lines.join("\n");
}

export function generateLoopReport({ targetDir = ".", runId, write = true } = {}) {
  assertValidRunId(runId);
  const statePath = getStatePath(targetDir, runId);
  if (!fs.existsSync(statePath)) {
    throw new Error(`Loop run '${runId}' not found at ${statePath}`);
  }
  const state = readStateFile(statePath);
  const validationErrors = validateLoopState(state);
  if (validationErrors.length > 0) {
    throw new Error(`Invalid loop state '${runId}': ${validationErrors.join("; ")}`);
  }

  const markdown = renderLoopReport(state);
  const reportPath = getReportPath(targetDir, runId);
  if (write) {
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, markdown, "utf8");
  }
  return {
    ok: true,
    runId,
    statePath,
    reportPath,
    markdown,
    prSummary: formatPrSummary({ state }),
  };
}

export function checkLoopRuns({ targetDir = "." } = {}) {
  const root = path.resolve(targetDir);
  const loopsDir = getLoopsDir(root);
  if (!fs.existsSync(loopsDir)) {
    return { ok: true, skipped: true, target: root, runs: [], errors: [] };
  }

  const entries = fs
    .readdirSync(loopsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  const runs = [];
  const errors = [];

  for (const entry of entries) {
    const statePath = path.join(loopsDir, entry.name, "state.json");
    if (!fs.existsSync(statePath)) {
      // Ignore directories that hold handoff/notes only without an initialized loop state.
      continue;
    }
    const relState = path.relative(root, statePath).replace(/\\/g, "/");
    let state;
    try {
      state = readStateFile(statePath);
    } catch (err) {
      errors.push(`[Invalid Loop State] ${relState}: ${err.message}`);
      runs.push({ runId: entry.name, ok: false, statePath, reportPath: null });
      continue;
    }

    const stateErrors = validateLoopState(state);
    if (state.runId && state.runId !== entry.name) {
      stateErrors.push(`runId '${state.runId}' does not match directory '${entry.name}'`);
    }
    for (const msg of stateErrors) {
      errors.push(`[Invalid Loop State] ${relState}: ${msg}`);
    }

    const reportPath = path.join(loopsDir, entry.name, "report.md");
    const relReport = path.relative(root, reportPath).replace(/\\/g, "/");
    let reportOk = true;
    if (!fs.existsSync(reportPath)) {
      // Active runs without a generated report are allowed? No, spec requires checking report consistency if report exists or if status is review/completed.
      if (state.status === "review" || state.status === "completed") {
        errors.push(`[Missing Loop Report] ${relReport}: run 'ai-ddd loop report --run-id ${entry.name}'`);
        reportOk = false;
      }
    } else {
      const reportText = fs.readFileSync(reportPath, "utf8");
      if (!reportText.includes(`Mode: ${state.mode}`)) {
        errors.push(`[Stale Loop Report] ${relReport}: missing or mismatched 'Mode: ${state.mode}'`);
        reportOk = false;
      }
      if (!reportText.includes(`Review-Unit: ${state.reviewUnit}`)) {
        errors.push(
          `[Stale Loop Report] ${relReport}: missing or mismatched 'Review-Unit: ${state.reviewUnit}'`
        );
        reportOk = false;
      }
    }

    runs.push({
      runId: entry.name,
      mode: state.mode,
      status: state.status,
      ok: stateErrors.length === 0 && reportOk,
      statePath,
      reportPath: fs.existsSync(reportPath) ? reportPath : null,
    });
  }

  if (runs.length === 0) {
    return { ok: true, skipped: true, target: root, runs: [], errors: [] };
  }

  return {
    ok: errors.length === 0,
    skipped: false,
    target: root,
    runs,
    errors,
  };
}

const TRUTHY_ENV_RE = /^(?:1|true|yes|on)$/i;
const COMMIT_SHA_RE = /^[0-9a-fA-F]{7,40}$/;

function resolveLoopConfig(targetDir, config) {
  if (config?.loop) {
    return {
      budgets: {
        ...DEFAULT_LOOP_CONFIG.budgets,
        ...(config.loop.budgets || {}),
      },
      killSwitchFile: config.loop.killSwitchFile || DEFAULT_LOOP_CONFIG.killSwitchFile,
      killSwitchEnv: config.loop.killSwitchEnv || DEFAULT_LOOP_CONFIG.killSwitchEnv,
    };
  }
  const loaded = loadProjectConfig(targetDir);
  if (loaded.exists && loaded.config?.loop) {
    return loaded.config.loop;
  }
  return {
    budgets: { ...DEFAULT_LOOP_CONFIG.budgets },
    killSwitchFile: DEFAULT_LOOP_CONFIG.killSwitchFile,
    killSwitchEnv: DEFAULT_LOOP_CONFIG.killSwitchEnv,
  };
}

function resolveGitConfig(targetDir, config) {
  if (config?.git) return config.git;
  const loaded = loadProjectConfig(targetDir);
  if (loaded.exists && loaded.config?.git) return loaded.config.git;
  return {
    baseBranch: DEFAULT_BASE_BRANCH,
    integrationBranch: DEFAULT_INTEGRATION_BRANCH,
    batchBranchPatterns: [...DEFAULT_BATCH_BRANCH_PATTERNS],
    hootlMergePolicy: { ...DEFAULT_HOOTL_MERGE_POLICY },
  };
}

export function checkKillSwitch({
  targetDir = ".",
  config = null,
  env = process.env,
} = {}) {
  const loopCfg = resolveLoopConfig(targetDir, config);
  const pausePath = path.join(path.resolve(targetDir), loopCfg.killSwitchFile);
  const filePaused = fs.existsSync(pausePath);
  const envVal = env && loopCfg.killSwitchEnv ? env[loopCfg.killSwitchEnv] : undefined;
  const envPaused = envVal !== undefined && TRUTHY_ENV_RE.test(String(envVal).trim());
  let reason = "";
  if (filePaused) {
    try {
      reason = fs.readFileSync(pausePath, "utf8").trim();
    } catch {
      reason = "";
    }
  } else if (envPaused) {
    reason = `Environment variable ${loopCfg.killSwitchEnv}=${envVal}`;
  }
  return {
    paused: filePaused || envPaused,
    source: filePaused ? "file" : envPaused ? "env" : null,
    file: loopCfg.killSwitchFile,
    envVar: loopCfg.killSwitchEnv,
    reason,
  };
}

export function setKillSwitch({
  targetDir = ".",
  config = null,
  paused = true,
  reason = "",
  now = new Date().toISOString(),
} = {}) {
  const loopCfg = resolveLoopConfig(targetDir, config);
  const pausePath = path.join(path.resolve(targetDir), loopCfg.killSwitchFile);
  if (paused) {
    fs.mkdirSync(path.dirname(pausePath), { recursive: true });
    const body = reason ? `${reason}\nPaused-At: ${now}\n` : `Paused-At: ${now}\n`;
    fs.writeFileSync(pausePath, body, "utf8");
  } else if (fs.existsSync(pausePath)) {
    fs.unlinkSync(pausePath);
  }
  return {
    ok: true,
    paused: Boolean(paused),
    file: loopCfg.killSwitchFile,
    pausePath,
    reason: paused ? String(reason || "") : "",
  };
}

export function evaluateLoopGuard({
  targetDir = ".",
  runId,
  change = "",
  config = null,
  env = process.env,
} = {}) {
  assertValidRunId(runId);
  const statePath = getStatePath(targetDir, runId);
  if (!fs.existsSync(statePath)) {
    throw new Error(`Loop run '${runId}' not found at ${statePath}`);
  }
  const state = readStateFile(statePath);
  const validationErrors = validateLoopState(state);
  if (validationErrors.length > 0) {
    throw new Error(`Invalid loop state '${runId}': ${validationErrors.join("; ")}`);
  }
  const loopCfg = resolveLoopConfig(targetDir, config);
  const killSwitch = checkKillSwitch({ targetDir, config: { loop: loopCfg }, env });
  const reviewCycles = Array.isArray(state.reviewCycles) ? state.reviewCycles : [];
  const iterations = Number(state.iterations || 0);
  const cleanChange = String(change || "").trim();
  const isExistingChange = cleanChange ? state.changes.some((c) => c.name === cleanChange) : true;
  const changeRetries = cleanChange
    ? reviewCycles.filter((rc) => rc.change === cleanChange && rc.outcome === "retry").length
    : 0;

  const reasons = [];
  if (killSwitch.paused) {
    reasons.push(
      `Kill switch active (${killSwitch.source}: ${killSwitch.reason || killSwitch.file})`
    );
  }
  if (state.status === "paused") {
    reasons.push(`Loop run '${runId}' status is 'paused'`);
  }
  if (state.changes.length > loopCfg.budgets.maxChanges) {
    reasons.push(
      `Change budget exceeded (${state.changes.length}/${loopCfg.budgets.maxChanges})`
    );
  } else if (!isExistingChange && state.changes.length >= loopCfg.budgets.maxChanges) {
    reasons.push(
      `Change budget reached (${state.changes.length}/${loopCfg.budgets.maxChanges}); cannot add '${cleanChange}'`
    );
  }
  if (iterations >= loopCfg.budgets.maxIterations) {
    reasons.push(
      `Iteration budget exceeded (${iterations}/${loopCfg.budgets.maxIterations})`
    );
  }
  if (cleanChange && changeRetries >= loopCfg.budgets.maxRetriesPerChange) {
    reasons.push(
      `Retry cap reached for '${cleanChange}' (${changeRetries}/${loopCfg.budgets.maxRetriesPerChange})`
    );
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    budgets: loopCfg.budgets,
    usage: {
      changes: state.changes.length,
      iterations,
      changeRetries,
    },
    killSwitch,
  };
}

export function evaluateExitCriteria({
  deterministicPassed = false,
  blockingFindings = 0,
  reportComplete = false,
} = {}) {
  const reasons = [];
  if (!deterministicPassed) {
    reasons.push("Deterministic verification checks have not passed");
  }
  const blocking = Number(blockingFindings);
  if (!Number.isFinite(blocking) || blocking < 0) {
    throw new Error(`Invalid blockingFindings '${blockingFindings}': expected non-negative number`);
  }
  if (blocking > 0) {
    reasons.push(`${blocking} blocking review finding(s) remain open`);
  }
  if (!reportComplete) {
    reasons.push("Structured loop report is incomplete");
  }
  return {
    canExit: reasons.length === 0,
    reasons,
  };
}

export function getMergeAuthority({ mode, targetBranch = "", config = null, targetDir = "." } = {}) {
  assertValidMode(mode);
  const gitCfg = resolveGitConfig(targetDir, config);
  const baseBranch = gitCfg.baseBranch || DEFAULT_BASE_BRANCH;
  const integrationBranch = gitCfg.integrationBranch || DEFAULT_INTEGRATION_BRANCH;
  const batchPatterns = Array.isArray(gitCfg.batchBranchPatterns)
    ? gitCfg.batchBranchPatterns
    : DEFAULT_BATCH_BRANCH_PATTERNS;
  const branch = String(targetBranch || baseBranch).trim();
  const isBaseBranch = branch === baseBranch;
  const isReleaseBranch = /^release\//.test(branch);
  const isBatchBranch =
    isReleaseBranch || batchPatterns.some((pattern) => matchesBranchPattern(branch, pattern));
  const isInternalBranch =
    !isBaseBranch &&
    !isReleaseBranch &&
    (branch === integrationBranch || isBatchBranch || /^feat(?:ure)?\//.test(branch));

  if (mode === "HITL") {
    return {
      mode,
      targetBranch: branch,
      authority: "human",
      canAutoMerge: false,
      reason: "HITL requires human merge approval for every change",
    };
  }
  if (mode === "HOTL") {
    if (isInternalBranch) {
      return {
        mode,
        targetBranch: branch,
        authority: "ai",
        canAutoMerge: true,
        reason: `HOTL allows AI merge into internal branch '${branch}' before final release review`,
      };
    }
    return {
      mode,
      targetBranch: branch,
      authority: "human",
      canAutoMerge: false,
      reason: `HOTL requires human approval for merge into '${branch}'`,
    };
  }
  // HOOTL: base branch merge governed solely by git.hootlMergePolicy (ISS-0057#4)
  const policy = gitCfg.hootlMergePolicy || DEFAULT_HOOTL_MERGE_POLICY;
  if (isBaseBranch || isReleaseBranch) {
    if (policy.enabled === true && policy.requireStrictCi !== false) {
      return {
        mode,
        targetBranch: branch,
        authority: "ai-policy",
        canAutoMerge: true,
        requireStrictCi: true,
        auditLogPath: policy.auditLogPath || DEFAULT_HOOTL_MERGE_POLICY.auditLogPath,
        reason: `HOOTL allows AI merge into '${branch}' under enabled git.hootlMergePolicy with strict CI`,
      };
    }
    return {
      mode,
      targetBranch: branch,
      authority: "blocked",
      canAutoMerge: false,
      requireStrictCi: policy.requireStrictCi !== false,
      auditLogPath: policy.auditLogPath || DEFAULT_HOOTL_MERGE_POLICY.auditLogPath,
      reason: `HOOTL autonomous merge into '${branch}' is disabled by git.hootlMergePolicy`,
    };
  }
  return {
    mode,
    targetBranch: branch,
    authority: "ai",
    canAutoMerge: true,
    reason: `HOOTL allows AI merge into internal branch '${branch}'`,
  };
}

export function recordReviewCycle({
  targetDir = ".",
  runId,
  change,
  reviewer = "independent-subagent",
  iteration,
  blockingFindings = 0,
  resolvedFindings = 0,
  deterministicPassed = false,
  outcome,
  note = "",
  now = new Date().toISOString(),
} = {}) {
  assertValidRunId(runId);
  const statePath = getStatePath(targetDir, runId);
  if (!fs.existsSync(statePath)) {
    throw new Error(`Loop run '${runId}' not found at ${statePath}`);
  }
  const state = readStateFile(statePath);
  const validationErrors = validateLoopState(state);
  if (validationErrors.length > 0) {
    throw new Error(`Invalid loop state '${runId}': ${validationErrors.join("; ")}`);
  }
  const cleanChange = String(change || "").trim();
  if (!cleanChange) {
    throw new Error("Missing required --change <name> for review-cycle");
  }
  const blocking = Number(blockingFindings);
  const resolved = Number(resolvedFindings);
  if (!Number.isFinite(blocking) || blocking < 0) {
    throw new Error(`Invalid blockingFindings '${blockingFindings}'`);
  }
  if (!Number.isFinite(resolved) || resolved < 0) {
    throw new Error(`Invalid resolvedFindings '${resolvedFindings}'`);
  }
  if (!Array.isArray(state.reviewCycles)) state.reviewCycles = [];
  const nextIteration =
    iteration !== undefined && Number.isFinite(Number(iteration))
      ? Number(iteration)
      : Number(state.iterations || 0) + 1;
  const resolvedOutcome =
    outcome || (deterministicPassed && blocking === 0 ? "pass" : "retry");

  const entry = {
    timestamp: now,
    iteration: nextIteration,
    change: cleanChange,
    reviewer: String(reviewer || "independent-subagent"),
    blockingFindings: blocking,
    resolvedFindings: resolved,
    deterministicPassed: Boolean(deterministicPassed),
    outcome: resolvedOutcome,
    note: String(note || ""),
  };
  state.reviewCycles.push(entry);
  state.iterations = Math.max(Number(state.iterations || 0) + 1, nextIteration);
  state.checkpoints.push({
    timestamp: now,
    change: cleanChange,
    status: resolvedOutcome === "pass" ? "review" : "in_progress",
    note: `review-cycle #${nextIteration}: ${resolvedOutcome} (blocking=${blocking}, resolved=${resolved})`,
  });
  state.updatedAt = now;
  writeStateFile(statePath, state);
  return { ok: true, statePath, entry, state };
}

function isMergeCommit(targetDir, commitSha) {
  try {
    const out = execFileSync(
      "git",
      ["-C", path.resolve(targetDir), "rev-list", "--parents", "-n", "1", commitSha],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    ).trim();
    const parts = out.split(/\s+/).filter(Boolean);
    return parts.length > 2;
  } catch {
    return true;
  }
}

export function planRollback({
  targetDir = ".",
  runId,
  commitSha,
  reason = "",
  execute = false,
  config = null,
  now = new Date().toISOString(),
} = {}) {
  assertValidRunId(runId);
  const sha = String(commitSha || "").trim();
  if (!COMMIT_SHA_RE.test(sha)) {
    throw new Error(`Invalid commit SHA '${commitSha}': expected 7-40 hex characters`);
  }
  const statePath = getStatePath(targetDir, runId);
  if (!fs.existsSync(statePath)) {
    throw new Error(`Loop run '${runId}' not found at ${statePath}`);
  }
  const state = readStateFile(statePath);
  const validationErrors = validateLoopState(state);
  if (validationErrors.length > 0) {
    throw new Error(`Invalid loop state '${runId}': ${validationErrors.join("; ")}`);
  }

  const mergeCommit = isMergeCommit(targetDir, sha);
  const args = mergeCommit
    ? ["revert", "-m", "1", "--no-edit", sha]
    : ["revert", "--no-edit", sha];
  const command = `git ${args.join(" ")}`;

  let executed = false;
  if (execute) {
    execFileSync("git", ["-C", path.resolve(targetDir), ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    executed = true;
  }

  const entry = {
    timestamp: now,
    commitSha: sha,
    mergeCommit,
    command,
    executed,
    reason: String(reason || ""),
  };
  if (!Array.isArray(state.rollbacks)) state.rollbacks = [];
  state.rollbacks.push(entry);
  state.checkpoints.push({
    timestamp: now,
    change: "(rollback)",
    status: state.status,
    note: `${executed ? "Reverted" : "Planned revert"} ${sha}${reason ? `: ${reason}` : ""}`,
  });
  state.updatedAt = now;
  writeStateFile(statePath, state);

  const gitCfg = resolveGitConfig(targetDir, config);
  const auditRel =
    gitCfg.hootlMergePolicy?.auditLogPath || DEFAULT_HOOTL_MERGE_POLICY.auditLogPath;
  const auditPath = path.join(path.resolve(targetDir), auditRel);
  fs.mkdirSync(path.dirname(auditPath), { recursive: true });
  fs.appendFileSync(
    auditPath,
    `${JSON.stringify({ type: "rollback", runId, ...entry })}\n`,
    "utf8"
  );

  return { ok: true, statePath, auditPath, entry, command, args, state };
}
