import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkDocsLinks } from "../src/docs-links.js";
import { verifyEvidence } from "../src/evidence.js";
import { checkAgentsClaudeSync, verifyProject } from "../src/verifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "ai-ddd.js");

function makeTempDir(prefix = "ai-ddd-docs-links-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeFile(dir, rel, content) {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { cwd: ROOT, encoding: "utf8" });
}

// 1. checkDocsLinks detects broken relative link and anchor with file:line while ignoring code fences
{
  const dir = makeTempDir();
  try {
    writeFile(dir, "docs/target.md", "# Real Heading\n\nBody.\n");
    writeFile(
      dir,
      "docs/guide.md",
      [
        "# Guide",
        "```markdown",
        "[ignored](missing-in-fence.md)",
        "```",
        "See [broken](missing.md) and [ok](target.md#real-heading) and [bad-anchor](target.md#nope).",
      ].join("\n")
    );
    const res = checkDocsLinks(dir, { scopes: ["docs"] });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("[Broken Doc Link]") && e.includes("docs/guide.md:5")));
    assert.ok(res.errors.some((e) => e.includes("[Broken Doc Anchor]") && e.includes("docs/guide.md:5")));
    assert.ok(!res.errors.some((e) => e.includes("missing-in-fence.md")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 2. checkAgentsClaudeSync detects drift and ignores line-1 translation header on .ja.md
{
  const dir = makeTempDir();
  try {
    writeFile(dir, "AGENTS.md", "# Agents\nLine 2\n");
    writeFile(dir, "CLAUDE.md", "# Agents\nLine 2\n");
    writeFile(dir, "AGENTS.ja.md", "<!-- ai-ddd-translation: source=AGENTS.md sha256=aaa locale=ja -->\n# エージェント\n");
    writeFile(dir, "CLAUDE.ja.md", "<!-- ai-ddd-translation: source=CLAUDE.md sha256=aaa locale=ja -->\n# エージェント\n");
    assert.deepEqual(checkAgentsClaudeSync(dir), []);

    writeFile(dir, "CLAUDE.md", "# Agents\nDrifted line\n");
    const drift = checkAgentsClaudeSync(dir);
    assert.equal(drift.length, 1);
    assert.match(drift[0], /\[Agent Doc Drift\] CLAUDE\.md:2/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. verify --profile docs runs link + agent-doc checks and skips empty active changes cleanly
{
  const dir = makeTempDir();
  try {
    writeFile(dir, "README.md", "# Demo\n\n[broken](does-not-exist.md)\n");
    const bad = verifyProject(dir, { profile: "docs" });
    assert.equal(bad.ok, false);
    assert.ok(bad.errors.some((e) => e.includes("[Broken Doc Link] README.md:3")));

    writeFile(dir, "README.md", "# Demo\n\nClean doc.\n");
    const ok = verifyProject(dir, { profile: "docs" });
    assert.equal(ok.ok, true, JSON.stringify(ok.errors));
    assert.equal(ok.stats.evidenceSkipped, true);

    const invalidProf = verifyProject(dir, { profile: "bogus" });
    assert.equal(invalidProf.ok, false);

    // evidence --check logs SKIP when 0 active changes exist
    const ev = verifyEvidence(dir);
    assert.equal(ev.ok, true);
    assert.equal(ev.skipped, true);

    const evCli = runCli(["evidence", "--check", "--target", dir]);
    assert.equal(evCli.status, 0);
    assert.match(evCli.stdout, /SKIP: No active OpenSpec changes found/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. Stale traceability matrix fails ddd verification
{
  const dir = makeTempDir();
  try {
    writeFile(dir, "ai-ddd.config.json", JSON.stringify({ schemaVersion: 2, context: { name: "demo", code: "DEM" } }));
    writeFile(dir, "openspec/config.yaml", "schema: ddd-driven\n");
    writeFile(dir, "docs/domain/ubiquitous-language.md", "# UL\n");
    writeFile(dir, "docs/domain/context-map.md", "# CM\n");
    writeFile(dir, "src/domain/shared/ok.ts", "export const ok = true;\n");
    writeFile(dir, "docs/traceability/matrix.md", "# Outdated\n");
    const stale = verifyProject(dir);
    assert.equal(stale.ok, false);
    assert.ok(stale.errors.some((e) => e.includes("[Stale Traceability Matrix]")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. Repository itself passes checkDocsLinks and checkAgentsClaudeSync
{
  const repoLinks = checkDocsLinks(ROOT);
  assert.equal(repoLinks.ok, true, JSON.stringify(repoLinks.errors));
  assert.deepEqual(checkAgentsClaudeSync(ROOT), []);
}

console.log("PASS: docs links, agent-doc parity, docs profile, and zero-change skip tests");
