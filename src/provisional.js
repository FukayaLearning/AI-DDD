import fs from "node:fs";
import path from "node:path";
import { RUN_ID_RE, validateLoopState } from "./loop.js";

export const DECISION_CLASSES = ["internal", "external-deferrable", "blocking"];
export const PROVISIONAL_BOUNDARIES = ["behavioral", "ui-copy"];
export const PROVISIONAL_RESOLUTIONS = ["promoted-permanent", "retired-fixed"];

const BOUNDARY_SET = new Set(PROVISIONAL_BOUNDARIES);
const RESOLUTION_SET = new Set(PROVISIONAL_RESOLUTIONS);

function lookupDotPath(obj, dotPath) {
  if (!obj || typeof obj !== "object" || !dotPath) {
    return { found: false, value: undefined };
  }
  const parts = String(dotPath).split(".").filter(Boolean);
  let cur = obj;
  for (const part of parts) {
    if (cur === null || typeof cur !== "object" || !(part in cur)) {
      return { found: false, value: undefined };
    }
    cur = cur[part];
  }
  if (cur === undefined) {
    return { found: false, value: undefined };
  }
  return { found: true, value: cur };
}

export function validateProvisionalBoundary(entry) {
  const errors = [];
  if (!entry || typeof entry !== "object") {
    return { ok: false, errors: ["Provisional entry must be an object"] };
  }
  const boundary = entry.boundary || "behavioral";
  if (!BOUNDARY_SET.has(boundary)) {
    errors.push(
      `Invalid boundary '${boundary}': expected one of ${PROVISIONAL_BOUNDARIES.join(", ")}`
    );
    return { ok: false, errors };
  }
  if (boundary === "ui-copy" && entry.envKey && String(entry.envKey).trim() !== "") {
    errors.push(
      `UI copy '${entry.id || entry.configKey || "(unnamed)"}' must be managed in presentation/i18n/ catalogs with TODO tracking, not via env override '${entry.envKey}'`
    );
  }
  return { ok: errors.length === 0, errors };
}

export function resolveConfigValue({
  envKey = "",
  configKey = "",
  defaultValue,
  env = process.env,
  config = {},
  parse,
} = {}) {
  const trimmedEnvKey = String(envKey || "").trim();
  if (trimmedEnvKey && env && Object.prototype.hasOwnProperty.call(env, trimmedEnvKey)) {
    const rawEnv = env[trimmedEnvKey];
    if (rawEnv !== undefined && rawEnv !== null && String(rawEnv) !== "") {
      const value = typeof parse === "function" ? parse(String(rawEnv), "env") : String(rawEnv);
      return { value, source: "env", key: trimmedEnvKey };
    }
  }

  const trimmedConfigKey = String(configKey || "").trim();
  if (trimmedConfigKey) {
    const lookedUp = lookupDotPath(config, trimmedConfigKey);
    if (lookedUp.found && lookedUp.value !== null && lookedUp.value !== "") {
      const value = typeof parse === "function" ? parse(lookedUp.value, "config") : lookedUp.value;
      return { value, source: "config", key: trimmedConfigKey };
    }
  }

  return { value: defaultValue, source: "default", key: trimmedConfigKey || trimmedEnvKey || "" };
}

export function loadProvisionalConfig(definitions = [], { env = process.env, config = {} } = {}) {
  const entries = Array.isArray(definitions)
    ? definitions
    : Object.entries(definitions).map(([id, def]) => ({ id, ...def }));

  const values = {};
  const meta = {};
  const errors = [];

  for (const entry of entries) {
    const check = validateProvisionalBoundary(entry);
    if (!check.ok) {
      errors.push(...check.errors);
      continue;
    }
    const id = entry.id || entry.configKey || entry.envKey;
    if (!id) {
      errors.push("Provisional config definition requires id, configKey, or envKey");
      continue;
    }
    const resolved = resolveConfigValue({
      envKey: entry.envKey,
      configKey: entry.configKey,
      defaultValue: entry.defaultValue,
      env,
      config,
      parse: entry.parse,
    });
    values[id] = resolved.value;
    meta[id] = {
      source: resolved.source,
      key: resolved.key,
      boundary: entry.boundary || "behavioral",
      todoId: entry.todoId || "",
      envKey: entry.envKey || "",
      configKey: entry.configKey || "",
    };
  }

  return { ok: errors.length === 0, values, meta, errors };
}

export function resolveProvisionalTodo({
  targetDir = ".",
  runId,
  todoId,
  resolution,
  note = "",
  now = new Date().toISOString(),
} = {}) {
  if (typeof runId !== "string" || !RUN_ID_RE.test(runId)) {
    throw new Error(`Invalid --run-id '${runId}': expected kebab-case matching ${RUN_ID_RE.source}`);
  }
  const cleanTodoId = String(todoId || "").trim();
  if (!cleanTodoId) {
    throw new Error("Missing required --todo-id <id>");
  }
  if (typeof resolution !== "string" || !RESOLUTION_SET.has(resolution)) {
    throw new Error(
      `Invalid --resolution '${resolution}': expected one of ${PROVISIONAL_RESOLUTIONS.join(", ")}`
    );
  }

  const statePath = path.join(path.resolve(targetDir), "docs", "loops", runId, "state.json");
  if (!fs.existsSync(statePath)) {
    throw new Error(`Loop run '${runId}' not found at ${statePath}`);
  }

  let state;
  try {
    state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  } catch (err) {
    throw new Error(`Invalid JSON in loop state ${statePath}: ${err.message}`);
  }
  const validationErrors = validateLoopState(state);
  if (validationErrors.length > 0) {
    throw new Error(`Invalid loop state '${runId}': ${validationErrors.join("; ")}`);
  }

  const todo = state.provisionalTodos.find((t) => t.id === cleanTodoId);
  if (!todo) {
    throw new Error(`Provisional TODO '${cleanTodoId}' not found in loop run '${runId}'`);
  }

  todo.resolution = resolution;
  todo.resolvedAt = now;
  if (note) {
    todo.note = String(note);
  }

  state.checkpoints.push({
    timestamp: now,
    change: "(todo-resolve)",
    status: state.status,
    note: `${cleanTodoId} -> ${resolution}${note ? `: ${note}` : ""}`,
  });
  state.updatedAt = now;
  fs.writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  return { ok: true, statePath, todo, state };
}
