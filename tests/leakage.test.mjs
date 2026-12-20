import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkSpecLeakage, findSpecFiles } from "../src/leakage.js";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-leakage-"));
}

function writeFile(dir, rel, content) {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

// 1. Detects default leakage patterns in English spec.md and reports file:line + term
{
  const dir = makeTempDir();
  try {
    writeFile(
      dir,
      "openspec/specs/orders/spec.md",
      "# Orders\n\nReturn ERR_INVALID_ORDER when Repository fails over HTTP with JSON.\n"
    );
    const findings = checkSpecLeakage(dir);
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("ERR_INVALID_ORDER")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("Repository")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("HTTP")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("JSON")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 2. Ignores translations (spec.ja.md), design.md, and archived changes
{
  const dir = makeTempDir();
  try {
    writeFile(dir, "openspec/specs/orders/spec.ja.md", "HTTP JSON Repository ERR_X\n");
    writeFile(dir, "openspec/changes/foo/design.md", "HTTP JSON Repository ERR_X\n");
    writeFile(
      dir,
      "openspec/changes/archive/2026-12-01-old/specs/orders/spec.md",
      "HTTP JSON Repository ERR_X\n"
    );
    assert.deepEqual(findSpecFiles(dir), []);
    assert.deepEqual(checkSpecLeakage(dir), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 3. Respects allowlist, denylist, and enabled: false
{
  const dir = makeTempDir();
  try {
    writeFile(
      dir,
      "openspec/changes/active/specs/orders/spec.md",
      "# Orders\n\nEmit JSON using AcmeInternal.\n"
    );
    assert.equal(checkSpecLeakage(dir, { enabled: false }).length, 0);

    const filtered = checkSpecLeakage(dir, {
      allowlist: ["JSON"],
      denylist: ["AcmeInternal"],
    });
    assert.equal(filtered.length, 1, JSON.stringify(filtered));
    assert.ok(filtered[0].includes("AcmeInternal"));
    assert.ok(filtered[0].includes("(denylist)"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 4. Clean domain vocabulary produces no findings
{
  const dir = makeTempDir();
  try {
    writeFile(
      dir,
      "openspec/specs/orders/spec.md",
      "# Orders\n\nAn Order is confirmed once Payment is authorized.\n"
    );
    assert.deepEqual(checkSpecLeakage(dir), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: spec leakage detector tests");
