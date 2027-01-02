import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildProjectConfig,
  DEFAULT_BASE_BRANCH,
  detectGitDefaultBranch,
  formatMergeCommitSubject,
  loadProjectConfig,
  normalizeBaseBranch,
} from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function makeTempDir(prefix = "ai-ddd-git-policy-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runCli(args, cwd = ROOT) {
  return spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8" });
}

// 1. normalizeBaseBranch & formatMergeCommitSubject
{
  assert.equal(normalizeBaseBranch(undefined), DEFAULT_BASE_BRANCH);
  assert.equal(normalizeBaseBranch("main"), "main");
  assert.equal(normalizeBaseBranch("release/v1.0"), "release/v1.0");
  for (const bad of ["", "bad branch", "../main", "main..foo", "/main", "main.lock", "a@{b}"]) {
    assert.throws(() => normalizeBaseBranch(bad), /Invalid base branch/);
  }
  assert.equal(
    formatMergeCommitSubject({
      summary: "Add git policy",
      issueId: "ISS-0009-FEATURE",
      change: "base-branch-and-merge-policy",
    }),
    "Add git policy (ISS-0009-FEATURE, Change: base-branch-and-merge-policy)"
  );
  assert.equal(formatMergeCommitSubject({ summary: "Docs tweak" }), "Docs tweak");
}

// 2. detectGitDefaultBranch falls back to master outside Git and detects branch inside Git
{
  const nonGit = makeTempDir();
  try {
    assert.equal(detectGitDefaultBranch(nonGit), "master");
    execFileSync("git", ["-c", "init.defaultBranch=main", "init"], { cwd: nonGit, stdio: "pipe" });
    assert.equal(detectGitDefaultBranch(nonGit), "main");
  } finally {
    fs.rmSync(nonGit, { recursive: true, force: true });
  }
}

// 3. buildProjectConfig & loadProjectConfig validate git section and keep backward defaults
{
  const dir = makeTempDir();
  try {
    const built = buildProjectConfig({
      contextName: "billing",
      baseBranch: "main",
    });
    assert.equal(built.git.baseBranch, "main");
    assert.equal(built.git.mergeMethod, "merge");

    // Existing config without git section defaults safely
    fs.writeFileSync(
      path.join(dir, "ai-ddd.config.json"),
      JSON.stringify({ schemaVersion: 2, context: { name: "x", code: "XXX" } }),
      "utf8"
    );
    const loadedDefault = loadProjectConfig(dir);
    assert.equal(loadedDefault.error, null);
    assert.equal(loadedDefault.config.git.baseBranch, "master");
    assert.equal(loadedDefault.config.git.mergeMethod, "merge");

    // Invalid mergeMethod fails
    fs.writeFileSync(
      path.join(dir, "ai-ddd.config.json"),
      JSON.stringify({ schemaVersion: 2, git: { baseBranch: "main", mergeMethod: "fast-forward" } }),
      "utf8"
    );
    const bad = loadProjectConfig(dir);
    assert.equal(bad.config, null);
    assert.match(bad.error, /mergeMethod/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. init --base-branch persists config and AGENTS/openspec config guidance; rejects invalid branch
{
  const dir = makeTempDir();
  try {
    const badInit = runCli(["init", "--target", dir, "--base-branch", "bad branch", "--yes"]);
    assert.equal(badInit.status, 1);
    assert.match(badInit.stderr, /Invalid base branch/);

    const okInit = runCli([
      "init",
      "--target", dir,
      "--name", "policy-ctx",
      "--context", "policy",
      "--lang", "typescript",
      "--dist", "library",
      "--base-branch", "main",
      "--yes",
    ]);
    assert.equal(okInit.status, 0, okInit.stderr);
    const loaded = loadProjectConfig(dir);
    assert.equal(loaded.config.git.baseBranch, "main");
    const agents = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    assert.match(agents, /`main`/);
    assert.match(agents, /merge commits/i);
    assert.match(agents, /ISS-<NNNN>-<TYPE>/);
    const osCfg = fs.readFileSync(path.join(dir, "openspec", "config.yaml"), "utf8");
    assert.match(osCfg, /Base Branch: main/);

    // loop init inherits configured git.baseBranch when --base is omitted
    const loopRes = runCli([
      "loop", "init",
      "--target", dir,
      "--run-id", "inherit-test",
      "--mode", "HOTL",
      "--unit", "epic/inherit",
      "--json",
    ]);
    assert.equal(loopRes.status, 0, loopRes.stderr);
    const loopJson = JSON.parse(loopRes.stdout);
    assert.equal(loopJson.state.baseBranch, "main");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. pr-scope defaults --base to origin/<config.git.baseBranch>
{
  const dir = makeTempDir();
  try {
    fs.writeFileSync(
      path.join(dir, "ai-ddd.config.json"),
      JSON.stringify({ schemaVersion: 2, git: { baseBranch: "main" } }),
      "utf8"
    );
    execFileSync("git", ["-c", "init.defaultBranch=main", "init"], { cwd: dir, stdio: "pipe" });
    execFileSync("git", ["config", "user.name", "Test"], { cwd: dir, stdio: "pipe" });
    execFileSync("git", ["config", "user.email", "t@example.com"], { cwd: dir, stdio: "pipe" });
    execFileSync("git", ["add", "-A"], { cwd: dir, stdio: "pipe" });
    execFileSync("git", ["commit", "-m", "base"], { cwd: dir, stdio: "pipe" });
    execFileSync("git", ["update-ref", "refs/remotes/origin/main", "HEAD"], { cwd: dir, stdio: "pipe" });
    execFileSync("git", ["checkout", "-b", "feat/x"], { cwd: dir, stdio: "pipe" });
    const res = runCli(["pr-scope", "--target", dir, "--json"]);
    assert.equal(res.status, 0, res.stderr);
    const json = JSON.parse(res.stdout);
    assert.equal(json.ok, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: git base branch and merge policy tests");
