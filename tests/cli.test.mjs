import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function runNodeCli(args, cwd = ROOT) {
  return execFileSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runShell(cmd, args, cwd) {
  try {
    return execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
  } catch (e) {
    console.error(`Command failed: ${cmd} ${args.join(" ")}\nSTDOUT:\n${e.stdout}\nSTDERR:\n${e.stderr}`);
    throw e;
  }
}

// 1. Test TypeScript init (binary dist) -> verify -> unit+browser C1 100% -> integration
{
  const dir = makeTempDir("ai-ddd-ts-");
  try {
    const out = runNodeCli([
      "init",
      "--target", dir,
      "--name", "billing-ctx",
      "--context", "billing",
      "--lang", "typescript",
      "--dist", "binary",
      "--yes",
    ]);
    assert.match(out, /Initialized OpenSpec \+ DDD project/);
    assert.ok(fs.existsSync(path.join(dir, "openspec", "schemas", "ddd-driven", "schema.yaml")));
    assert.ok(fs.existsSync(path.join(dir, "docs", "domain", "ubiquitous-language.md")));
    assert.ok(fs.existsSync(path.join(dir, "docs", "domain", "context-map.md")));
    assert.ok(fs.existsSync(path.join(dir, ".agents", "skills", "ddd-workflow", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(dir, ".agents", "skills", "loop-hotl", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(dir, ".agents", "skills", "loop-hootl", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(dir, ".claude", "skills", "loop-hotl", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(dir, ".github", "skills", "loop-hootl", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(dir, ".hermes", "skills", "loop-hotl", "SKILL.md")));

    const schemaText = fs.readFileSync(path.join(dir, "openspec", "schemas", "ddd-driven", "schema.yaml"), "utf8");
    assert.match(schemaText, /Git Workflow/);
    assert.match(schemaText, /Pre-Task Branching & Baseline Commit/);
    assert.match(schemaText, /Per-Task Atomic Commit/);

    const configText = fs.readFileSync(path.join(dir, "openspec", "config.yaml"), "utf8");
    assert.match(configText, /working branch/);
    assert.match(configText, /completing each individual task/);

    const skillText = fs.readFileSync(path.join(dir, ".agents", "skills", "ddd-workflow", "SKILL.md"), "utf8");
    assert.match(skillText, /Git Branching & Per-Task Commit Discipline/);
    assert.match(skillText, /1-Task = 1-Commit Rule/);

    assert.ok(fs.existsSync(path.join(dir, "AGENTS.md")));
    const agentsText = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    assert.match(agentsText, /Route All Change Requests Through OpenSpec Skills/);
    assert.match(agentsText, /Explicit Opt-Out Only/);
    assert.match(agentsText, /1-Task = 1-Commit Rule/);

    // Tactical-pattern x aggregate layout
    assert.ok(fs.existsSync(path.join(dir, "src", "domain", "entities", "health", "health_status.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "domain", "services", "health", "clock_port.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "application", "services", "health", "get_health.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "infrastructure", "mappers", "health", "clock_mapper.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "infrastructure", "repositories", "health", "system_clock_adapter.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "controllers", "health", "health_controller.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "views", "health", "health_view.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "i18n", "en.ts")));
    assert.equal(fs.existsSync(path.join(dir, "src", "domain", "health")), false);
    assert.equal(fs.existsSync(path.join(dir, "src", "infrastructure", "persistence")), false);
    assert.equal(fs.existsSync(path.join(dir, "src", "presentation", "web")), false);

    // Static verify and traceability check pass
    const vOut = runNodeCli(["verify", "--target", dir]);
    assert.match(vOut, /PASS:/);
    assert.match(runNodeCli(["trace", "--target", dir, "--check"]), /Generated/);

    // Unit + Browser + 100% C1 passes immediately
    runShell("npm", ["run", "test:unit"], dir);

    // Binary process integration test passes immediately
    runShell("npm", ["run", "test:integration"], dir);
    console.log("PASS: TypeScript skeleton init, verify, C1 100% browser unit test, and binary integration test");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 2. Test Python init (library dist) -> verify -> unit+browser C1 100% -> integration
{
  const dir = makeTempDir("ai-ddd-py-");
  try {
    runNodeCli([
      "init",
      "--target", dir,
      "--name", "shipping-ctx",
      "--context", "shipping",
      "--lang", "python",
      "--dist", "library",
      "--yes",
    ]);
    assert.ok(fs.existsSync(path.join(dir, "src", "domain", "entities", "health", "health.py")));
    assert.ok(fs.existsSync(path.join(dir, "src", "domain", "services", "health", "clock_port.py")));
    assert.ok(fs.existsSync(path.join(dir, "src", "application", "services", "health", "get_health.py")));
    assert.ok(fs.existsSync(path.join(dir, "src", "infrastructure", "mappers", "health", "clock_mapper.py")));
    assert.ok(fs.existsSync(path.join(dir, "src", "infrastructure", "repositories", "health", "system_clock_adapter.py")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "controllers", "health", "health_controller.py")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "views", "health", "health_view.py")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "i18n", "en.py")));
    assert.equal(fs.existsSync(path.join(dir, "src", "infrastructure", "persistence")), false);
    assert.equal(fs.existsSync(path.join(dir, "src", "presentation", "web")), false);
    runNodeCli(["verify", "--target", dir]);
    assert.match(runNodeCli(["trace", "--target", dir, "--check"]), /Generated/);
    runShell("bash", ["scripts/run-unit-tests.sh"], dir);
    runShell("bash", ["scripts/test-integration.sh"], dir);
    console.log("PASS: Python skeleton init, verify, C1 100% browser unit test, and library integration test");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. Test Go init (docker dist) -> Docker artifacts & verify pass
{
  const dir = makeTempDir("ai-ddd-go-");
  try {
    runNodeCli([
      "init",
      "--target", dir,
      "--name", "catalog-ctx",
      "--context", "catalog",
      "--lang", "go",
      "--dist", "docker",
      "--yes",
    ]);
    assert.ok(fs.existsSync(path.join(dir, "Dockerfile")));
    assert.ok(fs.existsSync(path.join(dir, "docker-compose.integration.yml")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "domain", "entities", "health", "health.go")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "domain", "services", "health", "clock_port.go")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "application", "services", "health", "get_health.go")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "infrastructure", "mappers", "health", "clock_mapper.go")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "infrastructure", "repositories", "health", "system_clock_adapter.go")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "presentation", "controllers", "health", "health_controller.go")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "presentation", "views", "health", "health_view.go")));
    assert.ok(fs.existsSync(path.join(dir, "internal", "presentation", "i18n", "en.go")));
    assert.equal(fs.existsSync(path.join(dir, "internal", "infrastructure", "persistence")), false);
    assert.equal(fs.existsSync(path.join(dir, "internal", "presentation", "web")), false);
    runNodeCli(["verify", "--target", dir]);
    assert.match(runNodeCli(["trace", "--target", dir, "--check"]), /Generated/);
    console.log("PASS: Go skeleton init (docker mode) and governance verify");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. Test Rust init (binary dist) -> verify -> cargo test --offline + browser -> integration
{
  const dir = makeTempDir("ai-ddd-rs-");
  try {
    runNodeCli([
      "init",
      "--target", dir,
      "--name", "ledger_ctx",
      "--context", "ledger",
      "--lang", "rust",
      "--dist", "binary",
      "--yes",
    ]);
    assert.ok(fs.existsSync(path.join(dir, "src", "domain", "entities", "health", "health.rs")));
    assert.ok(fs.existsSync(path.join(dir, "src", "domain", "services", "health", "clock_port.rs")));
    assert.ok(fs.existsSync(path.join(dir, "src", "application", "services", "health", "get_health.rs")));
    assert.ok(fs.existsSync(path.join(dir, "src", "infrastructure", "mappers", "health", "clock_mapper.rs")));
    assert.ok(fs.existsSync(path.join(dir, "src", "infrastructure", "repositories", "health", "system_clock_adapter.rs")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "controllers", "health", "health_controller.rs")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "views", "health", "health_view.rs")));
    assert.ok(fs.existsSync(path.join(dir, "src", "presentation", "i18n", "en.rs")));
    assert.equal(fs.existsSync(path.join(dir, "src", "infrastructure", "persistence")), false);
    assert.equal(fs.existsSync(path.join(dir, "src", "presentation", "web")), false);
    runNodeCli(["verify", "--target", dir]);
    assert.match(runNodeCli(["trace", "--target", dir, "--check"]), /Generated/);
    runShell("bash", ["scripts/test-unit-c1.sh"], dir);
    runShell("bash", ["scripts/test-integration.sh"], dir);
    console.log("PASS: Rust skeleton init, verify, cargo test --offline + browser test, and binary integration test");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. Test verify rejects: (a) layer violation, (b) inline coverage ignore, (c) branch in drivers/, (d) unauthorized exclusion
{
  const dir = makeTempDir("ai-ddd-neg-");
  try {
    runNodeCli([
      "init",
      "--target", dir,
      "--name", "neg-ctx",
      "--context", "neg",
      "--lang", "typescript",
      "--dist", "library",
      "--yes",
    ]);

    // (a) presentation importing infrastructure
    fs.appendFileSync(
      path.join(dir, "src", "presentation", "controllers", "health", "health_controller.ts"),
      '\nimport { SystemClockDriver } from "../../../infrastructure/drivers/clock/clock_driver.ts";\n'
    );
    // (b) inline ignore comment
    fs.appendFileSync(
      path.join(dir, "src", "domain", "shared", "result.ts"),
      "\n// v8 ignore next\n"
    );
    // (c) branch in drivers/
    fs.writeFileSync(
      path.join(dir, "src", "infrastructure", "drivers", "clock", "clock_driver.ts"),
      'export class SystemClockDriver { async readSystemIso() { if (true) { return "x"; } return "y"; } }\n'
    );
    // (d) unauthorized coverage exclude
    fs.writeFileSync(
      path.join(dir, "c1-coverage.config.json"),
      JSON.stringify({ exclude: ["src/domain/**"] })
    );

    let failed = false;
    try {
      runNodeCli(["verify", "--target", dir, "--json"]);
    } catch (e) {
      failed = true;
      const report = JSON.parse(e.stdout);
      assert.equal(report.ok, false);
      assert.ok(report.errors.some((m) => m.includes("Layer Dependency Violation")));
      assert.ok(report.errors.some((m) => m.includes("Inline Coverage Ignore Forbidden")));
      assert.ok(report.errors.some((m) => m.includes("Branchless Driver Violation")));
      assert.ok(report.errors.some((m) => m.includes("Unauthorized Coverage Exclusion")));
    }
    assert.ok(failed, "Expected ai-ddd verify to exit non-zero on governance violations");
    console.log("PASS: ai-ddd verify rejects all 4 governance violations accurately");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. Test init --locale ja, default en, and invalid locale rejection without writing files
{
  const jaDir = makeTempDir("ai-ddd-ja-");
  try {
    runNodeCli([
      "init",
      "--target", jaDir,
      "--name", "billing-ctx",
      "--context", "billing",
      "--lang", "typescript",
      "--dist", "binary",
      "--locale", "ja",
      "--yes",
    ]);
    const cfg = JSON.parse(fs.readFileSync(path.join(jaDir, "ai-ddd.config.json"), "utf8"));
    assert.equal(cfg.schemaVersion, 2);
    assert.equal(cfg.context.code, "BIL");
    assert.deepEqual(cfg.locale, { base: "en", supported: ["ja"] });
    const openspecCfg = fs.readFileSync(path.join(jaDir, "openspec", "config.yaml"), "utf8");
    assert.match(openspecCfg, /Base=en, Supported=ja/);
    const agentsText = fs.readFileSync(path.join(jaDir, "AGENTS.md"), "utf8");
    assert.match(agentsText, /Base locale is `en` and supported locales are `ja`/);
    const vOut = runNodeCli(["verify", "--target", jaDir]);
    assert.match(vOut, /PASS:/);
    const tOut = runNodeCli(["trace", "--target", jaDir, "--check"]);
    assert.match(tOut, /Generated/);
    runShell("npm", ["run", "test:unit"], jaDir);
    runShell("npm", ["run", "test:integration"], jaDir);
  } finally {
    fs.rmSync(jaDir, { recursive: true, force: true });
  }

  for (const [lang, dist, cmd, args] of [
    ["python", "library", "bash", ["scripts/run-unit-tests.sh"]],
    ["go", "docker", null, null],
    ["rust", "binary", "bash", ["scripts/test-unit-c1.sh"]],
  ]) {
    const d = makeTempDir(`ai-ddd-ja-${lang}-`);
    try {
      runNodeCli(["init", "--target", d, "--name", `ja-${lang}`, "--context", "billing", "--lang", lang, "--dist", dist, "--locale", "ja", "--yes"]);
      const lockRel = lang === "go" ? "internal/presentation/i18n/translations.lock.json" : "src/presentation/i18n/translations.lock.json";
      assert.ok(fs.existsSync(path.join(d, lockRel)), `Expected ${lockRel} for ${lang}`);
      assert.match(runNodeCli(["verify", "--target", d]), /PASS:/);
      assert.match(runNodeCli(["trace", "--target", d, "--check"]), /Generated/);
      if (cmd) runShell(cmd, args, d);
    } finally {
      fs.rmSync(d, { recursive: true, force: true });
    }
  }

  const enDir = makeTempDir("ai-ddd-en-");
  try {
    runNodeCli([
      "init",
      "--target", enDir,
      "--name", "orders-ctx",
      "--context", "ordering",
      "--context-code", "ORD",
      "--lang", "typescript",
      "--dist", "library",
      "--yes",
    ]);
    const cfg = JSON.parse(fs.readFileSync(path.join(enDir, "ai-ddd.config.json"), "utf8"));
    assert.equal(cfg.context.code, "ORD");
    assert.deepEqual(cfg.locale, { base: "en", supported: [] });
    assert.equal(
      fs.existsSync(path.join(enDir, "src", "presentation", "i18n", "translations.lock.json")),
      false,
      "Expected no translations.lock.json when supported locales is empty"
    );
    assert.match(runNodeCli(["verify", "--target", enDir]), /PASS:/);
  } finally {
    fs.rmSync(enDir, { recursive: true, force: true });
  }

  const badDir = path.join(os.tmpdir(), `ai-ddd-bad-locale-${Date.now()}`);
  let failed = false;
  try {
    runNodeCli([
      "init",
      "--target", badDir,
      "--name", "bad-ctx",
      "--context", "bad",
      "--lang", "typescript",
      "--dist", "library",
      "--locale", "invalid_locale!",
      "--yes",
    ]);
  } catch {
    failed = true;
  }
  assert.ok(failed, "Expected invalid locale to fail");
  assert.equal(fs.existsSync(badDir), false, "Expected no directory written on invalid locale");
  // Multiple supported locales (TypeScript full tests, others verify + trace)
  const multiDir = makeTempDir("ai-ddd-multi-");
  try {
    runNodeCli(["init", "--target", multiDir, "--name", "multi", "--context", "billing", "--lang", "typescript", "--dist", "binary", "--base-locale", "en", "--supported-locales", "ja,pt-BR", "--yes"]);
    const cfg = JSON.parse(fs.readFileSync(path.join(multiDir, "ai-ddd.config.json"), "utf8"));
    assert.deepEqual(cfg.locale, { base: "en", supported: ["ja", "pt-BR"] });
    assert.ok(fs.existsSync(path.join(multiDir, "docs", "domain", "ubiquitous-language.ja.md")));
    assert.ok(fs.existsSync(path.join(multiDir, "docs", "domain", "ubiquitous-language.pt-BR.md")));
    const i18nDir = path.join(multiDir, "src", "presentation", "i18n");
    const files = fs.readdirSync(i18nDir);
    for (const f of ["en.ts", "ja.ts", "pt-BR.ts", "translations.lock.json"]) {
      assert.ok(files.includes(f), `missing ${f}`);
    }
    const lock = JSON.parse(fs.readFileSync(path.join(i18nDir, "translations.lock.json"), "utf8"));
    assert.equal(lock.ja?.source, "en.ts");
    assert.equal(lock["pt-BR"]?.source, "en.ts");
    assert.match(runNodeCli(["verify", "--target", multiDir]), /PASS:/);
    assert.match(runNodeCli(["trace", "--target", multiDir, "--check"]), /Generated/);
    runShell("npm", ["run", "test:unit"], multiDir);
    runShell("npm", ["run", "test:integration"], multiDir);

    // Editing base catalog triggers [Stale Catalog Translation] until re-stamped via CLI
    const enCatalogPath = path.join(i18nDir, "en.ts");
    fs.appendFileSync(enCatalogPath, "// updated\n", "utf8");
    let staleOutput = "";
    try {
      runNodeCli(["verify", "--target", multiDir]);
    } catch (e) {
      staleOutput = `${e.stdout || ""}\n${e.stderr || ""}`;
    }
    assert.match(staleOutput, /\[Stale Catalog Translation\]/);
    runNodeCli(["i18n", "stamp", "--target", multiDir, "src/presentation/i18n/ja.ts"]);
    runNodeCli(["i18n", "stamp", "--target", multiDir, "src/presentation/i18n/pt-BR.ts"]);
    assert.match(runNodeCli(["verify", "--target", multiDir]), /PASS:/);
  } finally {
    fs.rmSync(multiDir, { recursive: true, force: true });
  }

  // Non-English base language
  const jaBaseDir = makeTempDir("ai-ddd-jabase-");
  try {
    runNodeCli(["init", "--target", jaBaseDir, "--name", "jabase", "--context", "billing", "--lang", "typescript", "--dist", "binary", "--base-locale", "ja", "--supported-locales", "en", "--yes"]);
    const cfg = JSON.parse(fs.readFileSync(path.join(jaBaseDir, "ai-ddd.config.json"), "utf8"));
    assert.deepEqual(cfg.locale, { base: "ja", supported: ["en"] });
    assert.ok(fs.existsSync(path.join(jaBaseDir, "docs", "domain", "ubiquitous-language.md")));
    assert.ok(fs.existsSync(path.join(jaBaseDir, "docs", "domain", "ubiquitous-language.en.md")));
    const files = fs.readdirSync(path.join(jaBaseDir, "src", "presentation", "i18n"));
    for (const f of ["ja.ts", "en.ts"]) assert.ok(files.includes(f), `missing catalog ${f}`);
    assert.match(runNodeCli(["verify", "--target", jaBaseDir]), /PASS:/);
    runShell("npm", ["run", "test:unit"], jaBaseDir);
    runShell("npm", ["run", "test:integration"], jaBaseDir);
  } finally {
    fs.rmSync(jaBaseDir, { recursive: true, force: true });
  }

  // Flag conflicts and invalid / colliding / empty locales exit 1 without writing files
  for (const extra of [
    ["--locale", "ja", "--base-locale", "en"],
    ["--locale", "ja", "--supported-locales", "fr"],
    ["--base-locale", "invalid_locale!"],
    ["--base-locale", ""],
    ["--base-locale", "   "],
    ["--locale", ""],
    ["--supported-locales", "ja,invalid!"],
    ["--base-locale", "en", "--supported-locales", "en,ja"],
  ]) {
    const d = path.join(os.tmpdir(), `ai-ddd-bad-flags-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    let bad = false;
    try {
      runNodeCli(["init", "--target", d, "--name", "bad", "--context", "bad", "--lang", "typescript", "--dist", "library", ...extra, "--yes"]);
    } catch {
      bad = true;
    }
    assert.ok(bad, `Expected failure for ${extra.join(" ")}`);
    assert.equal(fs.existsSync(d), false, `Expected no files for ${extra.join(" ")}`);
  }

  const emptySupDir = makeTempDir("ai-ddd-empty-sup-");
  try {
    runNodeCli(["init", "--target", emptySupDir, "--name", "empty-sup", "--context", "billing", "--lang", "typescript", "--dist", "library", "--base-locale", "en", "--supported-locales", "", "--yes"]);
    const cfg = JSON.parse(fs.readFileSync(path.join(emptySupDir, "ai-ddd.config.json"), "utf8"));
    assert.deepEqual(cfg.locale, { base: "en", supported: [] });
  } finally {
    fs.rmSync(emptySupDir, { recursive: true, force: true });
  }

  const extDir = makeTempDir("ai-ddd-ext-locale-");
  try {
    runNodeCli(["init", "--target", extDir, "--name", "ext-locale", "--context", "billing", "--lang", "typescript", "--dist", "library", "--base-locale", "en", "--supported-locales", "ja,en-US-u-ca-gregory", "--yes"]);
    const cfg = JSON.parse(fs.readFileSync(path.join(extDir, "ai-ddd.config.json"), "utf8"));
    assert.deepEqual(cfg.locale, { base: "en", supported: ["ja", "en-US-u-ca-gregory"] });
    assert.ok(fs.existsSync(path.join(extDir, "docs", "domain", "ubiquitous-language.en-US-u-ca-gregory.md")));
    assert.ok(fs.existsSync(path.join(extDir, "src", "presentation", "i18n", "en-US-u-ca-gregory.ts")));
    assert.ok(fs.existsSync(path.join(extDir, "src", "presentation", "i18n", "translations.lock.json")));
    assert.match(runNodeCli(["verify", "--target", extDir]), /PASS:/);
    runShell("npm", ["run", "test:unit"], extDir);
  } finally {
    fs.rmSync(extDir, { recursive: true, force: true });
  }
  console.log("PASS: init base/supported locales, legacy --locale, non-English base, and invalid/empty flag rejection");
}

// Generated config.yaml: rules scalars must be quoted so openspec parses them as
// string arrays (a bare "- Key: value" line is read as a mapping and ignored).
{
  const dir = makeTempDir("ai-ddd-rules-");
  try {
    runNodeCli([
      "init",
      "--target", dir,
      "--name", "rules-ctx",
      "--context", "rules",
      "--lang", "typescript",
      "--dist", "library",
      "--yes",
    ]);
    const configText = fs.readFileSync(path.join(dir, "openspec", "config.yaml"), "utf8");
    const lines = configText.split("\n");
    const rulesStart = lines.findIndex((line) => /^rules:/.test(line));
    assert.ok(rulesStart !== -1, "Expected a rules section in generated config.yaml");
    let rulesEnd = lines.length;
    for (let i = rulesStart + 1; i < lines.length; i += 1) {
      if (/^[A-Za-z]/.test(lines[i])) {
        rulesEnd = i;
        break;
      }
    }
    const ruleLines = lines.slice(rulesStart, rulesEnd).filter((line) => /^\s+- /.test(line));
    assert.ok(ruleLines.length > 0, "Expected rule list items in generated config.yaml");
    for (const line of ruleLines) {
      assert.match(line, /^\s+- "/, `Unquoted rule scalar: ${line.trim()}`);
    }

    // The openspec CLI must read rules.tasks as a string array without warning.
    const newOut = runShell("openspec", ["new", "change", "probe-rules"], dir);
    assert.doesNotMatch(newOut, /Rules for 'tasks' must be an array of strings/);
    const instrOut = runShell("openspec", ["instructions", "tasks", "--change", "probe-rules", "--json"], dir);
    const instr = JSON.parse(instrOut);
    assert.ok(Array.isArray(instr.rules), "Expected rules to be an array");
    assert.ok(instr.rules.some((r) => /Order TDD strictly:/.test(r)), "Expected the TDD ordering rule to be applied");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("PASS: generated config rules are quoted and parsed as string arrays");
}

// Generated config.yaml and AGENTS.md carry the verification evidence convention.
{
  const dir = makeTempDir("ai-ddd-evidence-");
  try {
    runNodeCli([
      "init",
      "--target", dir,
      "--name", "evidence-ctx",
      "--context", "evidence",
      "--lang", "typescript",
      "--dist", "library",
      "--yes",
    ]);
    const configText = fs.readFileSync(path.join(dir, "openspec", "config.yaml"), "utf8");
    assert.match(configText, /\[verify\]/, "config rules must mention [verify]");
    assert.match(configText, /evidence\/<task-id>/, "config rules must name evidence/<task-id>/");
    assert.match(configText, /Task:, Commit:, Files:, Result:/, "config rules must name README labels");
    assert.match(configText, /check\.sh/, "config rules must name check.sh");
    assert.match(configText, /review\.md/, "config rules must name review.md");
    assert.match(configText, /ai-ddd evidence --check/, "apply guidance must name ai-ddd evidence --check");

    const agentsText = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    assert.match(agentsText, /Verification Evidence/, "AGENTS.md must have a verification evidence section");
    assert.match(agentsText, /\[verify\]/, "AGENTS.md must mention [verify]");
    assert.match(agentsText, /evidence\/<task-id>/, "AGENTS.md must name evidence/<task-id>/");
    assert.match(agentsText, /ai-ddd evidence --check/, "AGENTS.md must name ai-ddd evidence --check");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("PASS: generated config and AGENTS.md carry verification evidence convention");
}

// ai-ddd roadmap generates and verifies the issue roadmap from docs/issues/.
{
  const dir = makeTempDir("ai-ddd-roadmap-cli-");
  try {
    const issuesDir = path.join(dir, "docs", "issues");
    fs.mkdirSync(issuesDir, { recursive: true });
    fs.writeFileSync(
      path.join(issuesDir, "ISS-0010-FEATURE.md"),
      [
        "---",
        "id: ISS-0010-FEATURE",
        "status: proposed",
        "category: QUAL",
        "agreed: 2026-11-30",
        "change: demo-change",
        "source: https://github.com/example/repo/issues/10",
        "title: Roadmap and issue IDs",
        "title_ja: ロードマップと課題ID",
        "---",
        "",
        "# ISS-0010-FEATURE: Roadmap and issue IDs",
      ].join("\n")
    );
    fs.mkdirSync(path.join(dir, "openspec", "changes", "demo-change"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "openspec", "changes", "demo-change", "proposal.md"),
      "# Proposal\n\nIssue: ISS-0010-FEATURE\n\n## Why\n"
    );

    const writeOut = runNodeCli(["roadmap", "--write", "--target", dir]);
    assert.match(writeOut, /Generated/);
    assert.ok(fs.existsSync(path.join(dir, "docs", "roadmap.md")));
    assert.ok(fs.existsSync(path.join(dir, "docs", "roadmap.ja.md")));
    assert.match(
      fs.readFileSync(path.join(dir, "docs", "roadmap.md"), "utf8"),
      /Roadmap and issue IDs/
    );
    assert.match(
      fs.readFileSync(path.join(dir, "docs", "roadmap.ja.md"), "utf8"),
      /ロードマップと課題ID/
    );

    const checkOut = runNodeCli(["roadmap", "--check", "--target", dir]);
    assert.match(checkOut, /PASS: Roadmap verification succeeded/);

    const json = JSON.parse(runNodeCli(["roadmap", "--check", "--target", dir, "--json"]));
    assert.equal(json.ok, true);
    assert.equal(json.summary.issues, 1);

    fs.writeFileSync(
      path.join(issuesDir, "ISS-0010-FEATURE.md"),
      fs
        .readFileSync(path.join(issuesDir, "ISS-0010-FEATURE.md"), "utf8")
        .replace("status: proposed", "status: doing")
    );

    let failure = null;
    try {
      runNodeCli(["roadmap", "--check", "--target", dir]);
    } catch (e) {
      failure = e;
    }
    assert.ok(failure, "roadmap --check must fail for an invalid status");
    assert.match(failure.stderr, /FAIL: Roadmap verification failed/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("PASS: ai-ddd roadmap generates and verifies roadmaps");
}

// ai-ddd roadmap --check skips projects without docs/issues/.
{
  const dir = makeTempDir("ai-ddd-roadmap-cli-missing-");
  try {
    const skipOut = runNodeCli(["roadmap", "--check", "--target", dir]);
    assert.match(skipOut, /SKIP: No docs\/issues\//);
    const skipJson = JSON.parse(
      runNodeCli(["roadmap", "--check", "--target", dir, "--json"])
    );
    assert.equal(skipJson.skipped, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("PASS: ai-ddd roadmap skips projects without docs/issues/");
}

// ai-ddd roadmap --check --base verifies the branch contains the base.
{
  const dir = makeTempDir("ai-ddd-roadmap-base-");
  try {
    const issuesDir = path.join(dir, "docs", "issues");
    fs.mkdirSync(issuesDir, { recursive: true });
    fs.writeFileSync(
      path.join(issuesDir, "ISS-0010-FEATURE.md"),
      [
        "---",
        "id: ISS-0010-FEATURE",
        "status: proposed",
        "category: QUAL",
        "agreed: 2026-11-30",
        "change: demo-change",
        "source: https://github.com/example/repo/issues/10",
        "title: Roadmap and issue IDs",
        "title_ja: ロードマップと課題ID",
        "---",
        "",
        "# ISS-0010-FEATURE: Roadmap and issue IDs",
      ].join("\n")
    );
    fs.mkdirSync(path.join(dir, "openspec", "changes", "demo-change"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "openspec", "changes", "demo-change", "proposal.md"),
      "# Proposal\n\nIssue: ISS-0010-FEATURE\n\n## Why\n"
    );
    runNodeCli(["roadmap", "--write", "--target", dir]);

    runShell("git", ["init"], dir);
    runShell("git", ["config", "user.email", "test@example.com"], dir);
    runShell("git", ["config", "user.name", "Test"], dir);
    runShell("git", ["add", "-A"], dir);
    runShell("git", ["commit", "-m", "initial"], dir);
    runShell("git", ["branch", "base"], dir);

    const pass = runNodeCli(["roadmap", "--check", "--target", dir, "--base", "base"]);
    assert.match(pass, /PASS: Roadmap verification succeeded/);

    runShell("git", ["checkout", "-b", "feature"], dir);
    fs.appendFileSync(path.join(issuesDir, "ISS-0010-FEATURE.md"), "\n<!-- feature -->\n");
    runShell("git", ["add", "-A"], dir);
    runShell("git", ["commit", "-m", "feature"], dir);

    runShell("git", ["checkout", "base"], dir);
    fs.appendFileSync(path.join(issuesDir, "ISS-0010-FEATURE.md"), "\n<!-- base -->\n");
    runShell("git", ["add", "-A"], dir);
    runShell("git", ["commit", "-m", "base"], dir);
    runShell("git", ["checkout", "feature"], dir);

    let failure = null;
    try {
      runNodeCli(["roadmap", "--check", "--target", dir, "--base", "base"]);
    } catch (e) {
      failure = e;
    }
    assert.ok(failure, "roadmap --check --base must fail when the branch is behind");
    assert.match(failure.stderr, /\[Base Branch Behind\]/);

    const missing = makeTempDir("ai-ddd-roadmap-base-missing-");
    try {
      const skip = runNodeCli(["roadmap", "--check", "--target", missing, "--base", "base"]);
      assert.match(skip, /SKIP: No docs\/issues\//);
    } finally {
      fs.rmSync(missing, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("PASS: ai-ddd roadmap --check --base verifies branch sync");
}

// ai-ddd glossary verifies term IDs, translation freshness, and relative links.
{
  const dir = makeTempDir("ai-ddd-glossary-cli-");
  try {
    fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs", "issue-rules.md"), "# Rules\n\nRules body.\n");

    const master = `# Glossary

## Platform Meta Terms

| Term ID | Term | Definition |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | A specification style. |
| Request | Request | A human need. |
| Issue | Issue | A problem. See [rules](issue-rules.md#rules). |
| Requirement Specification | Requirement Specification | A behavior contract. |
| Design | Design | How a requirement is realized. |
`;
    const ja = `# 用語集

## プラットフォームのメタ用語

| Term ID | 用語 | 定義 |
| :--- | :--- | :--- |
| USDM | Universal Specification Describing Manner | 仕様記法。 |
| Request | 要求 | 人間のニーズ。 |
| Issue | 課題 | 問題。[rules](issue-rules.md#rules) を参照。 |
| Requirement Specification | 要件・仕様 | 振る舞いの契約。 |
| Design | 設計 | 要件の実現方法。 |
`;
    fs.writeFileSync(path.join(dir, "docs", "glossary.md"), master);
    fs.writeFileSync(path.join(dir, "docs", "glossary.ja.md"), ja);
    runNodeCli(["i18n", "stamp", "--target", dir, "docs/glossary.ja.md"]);

    const passOut = runNodeCli(["glossary", "--check", "--target", dir]);
    assert.match(passOut, /PASS: Glossary verification succeeded/);

    const passJson = JSON.parse(runNodeCli(["glossary", "--check", "--target", dir, "--json"]));
    assert.equal(passJson.ok, true);
    assert.equal(passJson.skipped, false);
    assert.equal(passJson.terms.english, 5);
    assert.equal(passJson.terms.japanese, 5);

    const empty = makeTempDir("ai-ddd-glossary-cli-empty-");
    try {
      const skipOut = runNodeCli(["glossary", "--check", "--target", empty]);
      assert.match(skipOut, /SKIP: No docs\/glossary\.md/);
      const skipJson = JSON.parse(runNodeCli(["glossary", "--check", "--target", empty, "--json"]));
      assert.equal(skipJson.ok, true);
      assert.equal(skipJson.skipped, true);
    } finally {
      fs.rmSync(empty, { recursive: true, force: true });
    }

    fs.writeFileSync(
      path.join(dir, "docs", "glossary.md"),
      master.replace("| Design | Design | How a requirement is realized. |\n", "")
    );

    let failure = null;
    try {
      runNodeCli(["glossary", "--check", "--target", dir]);
    } catch (e) {
      failure = e;
    }
    assert.ok(failure, "glossary --check must fail when a required term is missing");
    assert.match(failure.stderr, /\[Missing Required Term\]/);

    let jsonFailure = null;
    try {
      runNodeCli(["glossary", "--check", "--target", dir, "--json"]);
    } catch (e) {
      jsonFailure = e;
    }
    assert.ok(jsonFailure, "glossary --check --json must exit non-zero on failure");
    const failedJson = JSON.parse(jsonFailure.stdout);
    assert.equal(failedJson.ok, false);
    assert.ok(failedJson.errors.some((err) => err.includes("[Missing Required Term]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("PASS: ai-ddd glossary verifies term IDs, translation freshness, and relative links");
}
