import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildProjectConfig, loadProjectConfig } from "../src/config.js";
import {
  findPlaywrightChromium,
  formatDoctorReport,
  inspectToolchains,
} from "../src/doctor.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BIN = path.join(ROOT, "bin", "ai-ddd.js");

function makeRunner(available) {
  return (cmd) => {
    if (cmd in available) return available[cmd];
    throw new Error(`${cmd}: not found`);
  };
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeFile(root, rel, content) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
  return full;
}

// 1. Warn mode returns ok: true even when required toolchains (including Playwright) are missing
{
  const report = inspectToolchains({
    runner: makeRunner({ node: "v22.0.0" }),
    playwrightFinder: () => null,
    requireAll: false,
  });
  assert.equal(report.ok, true);
  assert.deepEqual(report.missingRequired, ["go", "python", "rust", "playwright"]);
  assert.ok(report.missingOptional.includes("docker"));
  const formatted = formatDoctorReport(report);
  assert.ok(formatted.includes("[MISSING] Go"));
  assert.ok(formatted.includes("[MISSING] Playwright (Chromium)"));
  assert.ok(formatted.includes("Playwright Chromium not found"));
  assert.equal(formatted.includes("npx not found"), false);
}

// 2. --require-all fails when a required language toolchain is missing
{
  const report = inspectToolchains({
    runner: makeRunner({
      node: "v22.0.0",
      python3: "Python 3.12",
      cargo: "cargo 1.80",
      "/mock/chrome": "Google Chrome for Testing 159.0.0.0",
    }),
    playwrightFinder: () => "/mock/chrome",
    requireAll: true,
  });
  assert.equal(report.ok, false);
  assert.deepEqual(report.missingRequired, ["go"]);
}

// 3. --require-all fails when Playwright Chromium is missing even if all languages are present
{
  const base = { node: "v22.0.0", go: "go1.22", python3: "Python 3.12", cargo: "cargo 1.80" };
  const report = inspectToolchains({
    runner: makeRunner(base),
    playwrightFinder: () => null,
    requireAll: true,
  });
  assert.equal(report.ok, false);
  assert.deepEqual(report.missingRequired, ["playwright"]);
}

// 4. Docker is required only when distribution is 'docker'
{
  const base = {
    node: "v22.0.0",
    go: "go1.22",
    python3: "Python 3.12",
    cargo: "cargo 1.80",
    "/mock/chrome": "Google Chrome for Testing 159.0.0.0",
  };
  for (const dist of [undefined, "library", "binary"]) {
    const report = inspectToolchains({
      runner: makeRunner(base),
      playwrightFinder: () => "/mock/chrome",
      distribution: dist,
      requireAll: true,
    });
    assert.equal(report.ok, true, `expected ok for distribution=${dist}`);
    assert.deepEqual(report.missingRequired, []);
  }

  const dockerReport = inspectToolchains({
    runner: makeRunner(base),
    playwrightFinder: () => "/mock/chrome",
    distribution: "docker",
    requireAll: true,
  });
  assert.equal(dockerReport.ok, false);
  assert.deepEqual(dockerReport.missingRequired, ["docker"]);
}

// 5. Distribution resolution from ai-ddd.config.json and openspec/config.yaml fallback
{
  const base = {
    node: "v22.0.0",
    go: "go1.22",
    python3: "Python 3.12",
    cargo: "cargo 1.80",
    "/mock/chrome": "Google Chrome for Testing 159.0.0.0",
  };
  const cfgDir = makeTempDir("ai-ddd-doc-cfg-");
  try {
    const cfg = buildProjectConfig({
      contextName: "billing",
      contextCode: "BIL",
      distribution: "docker",
    });
    assert.equal(cfg.distribution, "docker");
    writeFile(cfgDir, "ai-ddd.config.json", JSON.stringify(cfg, null, 2));
    const loaded = loadProjectConfig(cfgDir);
    assert.equal(loaded.error, null);
    assert.equal(loaded.config.distribution, "docker");

    const report = inspectToolchains({
      targetDir: cfgDir,
      runner: makeRunner(base),
      playwrightFinder: () => "/mock/chrome",
      requireAll: true,
    });
    assert.equal(report.distribution, "docker");
    assert.equal(report.ok, false);
    assert.deepEqual(report.missingRequired, ["docker"]);
  } finally {
    fs.rmSync(cfgDir, { recursive: true, force: true });
  }

  const yamlDir = makeTempDir("ai-ddd-doc-yaml-");
  try {
    writeFile(yamlDir, "ai-ddd.config.json", JSON.stringify({ schemaVersion: 2, context: { name: "x", code: "XXX" } }));
    writeFile(yamlDir, "openspec/config.yaml", "schema: ddd-driven\ncontext: |\n  Distribution: docker\n");
    const report = inspectToolchains({
      targetDir: yamlDir,
      runner: makeRunner(base),
      playwrightFinder: () => "/mock/chrome",
      requireAll: true,
    });
    assert.equal(report.distribution, "docker");
    assert.equal(report.ok, false);
    assert.deepEqual(report.missingRequired, ["docker"]);
  } finally {
    fs.rmSync(yamlDir, { recursive: true, force: true });
  }
}

// 6. Invalid distribution rejected by buildProjectConfig, loadProjectConfig, and inspectToolchains
{
  assert.throws(
    () => buildProjectConfig({ contextName: "billing", contextCode: "BIL", distribution: "dokcer" }),
    /Unsupported distribution/
  );
  assert.throws(
    () => inspectToolchains({ distribution: "Docker", runner: makeRunner({}), playwrightFinder: () => null }),
    /Unsupported distribution/
  );
  const badDir = makeTempDir("ai-ddd-doc-bad-");
  try {
    writeFile(badDir, "ai-ddd.config.json", JSON.stringify({ distribution: "invalid" }));
    const loaded = loadProjectConfig(badDir);
    assert.ok(loaded.error && loaded.error.includes("Invalid 'distribution'"));
    assert.throws(
      () => inspectToolchains({ targetDir: badDir, runner: makeRunner({}), playwrightFinder: () => null }),
      /Unsupported distribution/
    );
  } finally {
    fs.rmSync(badDir, { recursive: true, force: true });
  }
}

// 7. findPlaywrightChromium resolves env override, PLAYWRIGHT_BROWSERS_PATH, ~/.cache/ms-playwright, and null
{
  const tmp = makeTempDir("ai-ddd-pw-find-");
  try {
    const emptyHome = path.join(tmp, "empty-home");
    fs.mkdirSync(emptyHome, { recursive: true });
    assert.equal(findPlaywrightChromium({ env: {}, homeDir: emptyHome }), null);

    const explicitExe = writeFile(tmp, "custom/chrome", "");
    assert.equal(
      findPlaywrightChromium({
        env: { PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: explicitExe },
        homeDir: emptyHome,
      }),
      explicitExe
    );

    const browsersPath = path.join(tmp, "browsers");
    const browsersExe = writeFile(
      browsersPath,
      "chromium-1255/chrome-linux64/chrome",
      ""
    );
    assert.equal(
      findPlaywrightChromium({
        env: { PLAYWRIGHT_BROWSERS_PATH: browsersPath },
        homeDir: emptyHome,
      }),
      browsersExe
    );

    const homeWithCache = path.join(tmp, "home-cache");
    const cacheExe = writeFile(
      homeWithCache,
      ".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
      ""
    );
    assert.equal(
      findPlaywrightChromium({ env: {}, homeDir: homeWithCache }),
      cacheExe
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// 8. CLI doctor subcommand tests (--json, invalid --dist rejection, openspec/config.yaml fallback)
{
  const raw = execFileSync(process.execPath, [BIN, "doctor", "--json"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  const parsed = JSON.parse(raw);
  assert.equal(typeof parsed.ok, "boolean");
  assert.ok(Array.isArray(parsed.tools));
  assert.ok(parsed.tools.some((t) => t.id === "playwright" && t.required === true));

  for (const badDist of ["invalid", "Docker"]) {
    let failed = false;
    try {
      execFileSync(process.execPath, [BIN, "doctor", "--dist", badDist, "--require-all"], {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (err) {
      failed = true;
      assert.equal(err.status, 1);
      assert.match(String(err.stderr), /Unsupported distribution/);
    }
    assert.equal(failed, true, `expected exit 1 for --dist ${badDist}`);
  }

  const yamlDir = makeTempDir("ai-ddd-doc-cli-yaml-");
  try {
    writeFile(yamlDir, "openspec/config.yaml", "schema: ddd-driven\ncontext: |\n  Distribution: docker\n");
    const out = execFileSync(process.execPath, [BIN, "doctor", "--target", yamlDir, "--json"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    const report = JSON.parse(out);
    assert.equal(report.distribution, "docker");
    const dockerTool = report.tools.find((t) => t.id === "docker");
    assert.equal(dockerTool?.required, true);
  } finally {
    fs.rmSync(yamlDir, { recursive: true, force: true });
  }
}

console.log("PASS: doctor toolchain inspection tests");
