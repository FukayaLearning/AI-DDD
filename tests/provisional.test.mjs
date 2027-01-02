import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkSpecLeakage } from "../src/leakage.js";
import { generateLoopReport, initLoopRun, recordCheckpoint } from "../src/loop.js";
import {
  DECISION_CLASSES,
  loadProvisionalConfig,
  PROVISIONAL_BOUNDARIES,
  PROVISIONAL_RESOLUTIONS,
  resolveConfigValue,
  resolveProvisionalTodo,
  validateProvisionalBoundary,
} from "../src/provisional.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function makeTmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-provisional-"));
}

// 1. Exported constants match ISS-0058 policy
assert.deepEqual(DECISION_CLASSES, ["internal", "external-deferrable", "blocking"]);
assert.deepEqual(PROVISIONAL_BOUNDARIES, ["behavioral", "ui-copy"]);
assert.deepEqual(PROVISIONAL_RESOLUTIONS, ["promoted-permanent", "retired-fixed"]);

// 2. Precedence: env > config > default (empty env falls through, dot-path, parse)
{
  const env = { RETRY_MAX: "9", EMPTY_ENV: "" };
  const config = { retry: { max: 5 }, feature: { flag: true } };

  const fromEnv = resolveConfigValue({
    envKey: "RETRY_MAX",
    configKey: "retry.max",
    defaultValue: 3,
    env,
    config,
    parse: (v) => Number(v),
  });
  assert.deepEqual(fromEnv, { value: 9, source: "env", key: "RETRY_MAX" });

  const fromConfigAfterEmpty = resolveConfigValue({
    envKey: "EMPTY_ENV",
    configKey: "retry.max",
    defaultValue: 3,
    env,
    config,
    parse: (v) => Number(v),
  });
  assert.deepEqual(fromConfigAfterEmpty, { value: 5, source: "config", key: "retry.max" });

  const fromDefault = resolveConfigValue({
    envKey: "MISSING_ENV",
    configKey: "missing.path",
    defaultValue: 3,
    env,
    config,
  });
  assert.deepEqual(fromDefault, { value: 3, source: "default", key: "missing.path" });
}

// 3. UI copy boundary rejects envKey overrides
{
  const bad = validateProvisionalBoundary({
    id: "welcome-text",
    boundary: "ui-copy",
    envKey: "WELCOME_MSG",
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.includes("presentation/i18n/")));

  const okCopy = validateProvisionalBoundary({ id: "welcome-text", boundary: "ui-copy" });
  assert.equal(okCopy.ok, true);

  const loadedBad = loadProvisionalConfig([
    { id: "copy", boundary: "ui-copy", envKey: "COPY_ENV", defaultValue: "hi" },
  ]);
  assert.equal(loadedBad.ok, false);

  const loadedGood = loadProvisionalConfig(
    [
      {
        id: "timeoutMs",
        boundary: "behavioral",
        envKey: "TIMEOUT_MS",
        configKey: "http.timeoutMs",
        defaultValue: 5000,
        todoId: "TODO-1",
        parse: (v) => Number(v),
      },
    ],
    { env: {}, config: { http: { timeoutMs: 2500 } } }
  );
  assert.equal(loadedGood.ok, true);
  assert.equal(loadedGood.values.timeoutMs, 2500);
  assert.equal(loadedGood.meta.timeoutMs.source, "config");
  assert.equal(loadedGood.meta.timeoutMs.todoId, "TODO-1");
}

// 4. resolveProvisionalTodo + CLI todo-resolve + report rendering
{
  const dir = makeTmp();
  try {
    initLoopRun({ targetDir: dir, runId: "demo-run", mode: "HOTL", reviewUnit: "epic/demo" });
    recordCheckpoint({
      targetDir: dir,
      runId: "demo-run",
      todo: { id: "TODO-1", summary: "Retry threshold", configKey: "RETRY_MAX", trigger: "Batch review" },
    });
    recordCheckpoint({
      targetDir: dir,
      runId: "demo-run",
      todo: { id: "TODO-2", summary: "Banner wording", configKey: "i18n.banner", trigger: "UX sign-off" },
    });

    const out = execFileSync(
      process.execPath,
      [
        CLI,
        "loop",
        "todo-resolve",
        "--target",
        dir,
        "--run-id",
        "demo-run",
        "--todo-id",
        "TODO-1",
        "--resolution",
        "promoted-permanent",
        "--note",
        "Keep configurable",
        "--json",
      ],
      { encoding: "utf8" }
    );
    const parsed = JSON.parse(out);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.todo.resolution, "promoted-permanent");
    assert.ok(parsed.todo.resolvedAt);
    assert.equal(parsed.todo.note, "Keep configurable");

    const r2 = resolveProvisionalTodo({
      targetDir: dir,
      runId: "demo-run",
      todoId: "TODO-2",
      resolution: "retired-fixed",
      note: "Finalized in catalog",
    });
    assert.equal(r2.todo.resolution, "retired-fixed");

    const rep = generateLoopReport({ targetDir: dir, runId: "demo-run", write: true });
    assert.ok(rep.markdown.includes("promoted-permanent"));
    assert.ok(rep.markdown.includes("retired-fixed"));

    assert.throws(
      () =>
        resolveProvisionalTodo({
          targetDir: dir,
          runId: "demo-run",
          todoId: "TODO-1",
          resolution: "keep-forever",
        }),
      /Invalid --resolution/
    );
    assert.throws(
      () =>
        resolveProvisionalTodo({
          targetDir: dir,
          runId: "demo-run",
          todoId: "TODO-999",
          resolution: "retired-fixed",
        }),
      /not found/
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. spec-leakage env-access rule catches raw env reads
{
  const dir = makeTmp();
  try {
    const specDir = path.join(dir, "openspec", "changes", "demo", "specs", "orders");
    fs.mkdirSync(specDir, { recursive: true });
    fs.writeFileSync(
      path.join(specDir, "spec.md"),
      [
        "# Spec",
        "- read process.env.RETRY_LIMIT",
        "- read os.environ",
        "- read os.getenv",
        "- read os.Getenv",
        "- read env::var",
      ].join("\n"),
      "utf8"
    );
    const findings = checkSpecLeakage(dir);
    for (const term of [
      "process.env.RETRY_LIMIT",
      "os.environ",
      "os.getenv",
      "os.Getenv",
      "env::var",
    ]) {
      assert.ok(
        findings.some((f) => f.includes(`'${term}' (env-access)`)),
        `Expected env-access finding for ${term}; got ${JSON.stringify(findings)}`
      );
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. design.md template has Provisional External Specifications section while schema stays version 4
{
  const designTemplate = fs.readFileSync(
    path.join(ROOT, "schemas", "ddd-driven", "templates", "design.md"),
    "utf8"
  );
  assert.ok(designTemplate.includes("## Provisional External Specifications"));
  const schemaYaml = fs.readFileSync(
    path.join(ROOT, "schemas", "ddd-driven", "schema.yaml"),
    "utf8"
  );
  assert.match(schemaYaml, /^version:\s*4\s*$/m);
}

console.log("PASS: provisional external specification tests");
