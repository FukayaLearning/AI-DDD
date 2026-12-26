import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadProjectConfig } from "../src/config.js";
import { checkSpecLeakage, findSpecFiles } from "../src/leakage.js";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ai-ddd-leakage-"));
}

function writeFile(dir, rel, content) {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

// 1. Detects default leakage patterns including internal CamelCase class names
{
  const dir = makeTempDir();
  try {
    writeFile(
      dir,
      "openspec/changes/active/specs/orders/spec.md",
      "# Orders\n\nReturn ERR_INVALID_ORDER when InvoiceService or OrderMapperImpl calls Repository over HTTP with JSON.\n"
    );
    const findings = checkSpecLeakage(dir);
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("ERR_INVALID_ORDER")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("InvoiceService") && f.includes("(internal-class)")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("OrderMapperImpl") && f.includes("(internal-class)")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("Repository")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("HTTP")));
    assert.ok(findings.some((f) => f.includes("spec.md:3") && f.includes("JSON")));
    // Verify no duplicate reporting of identical match on same line
    const invoiceHits = findings.filter((f) => f.includes("'InvoiceService'"));
    assert.equal(invoiceHits.length, 1);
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
    assert.deepEqual(findSpecFiles(dir, { scanAll: true }), []);
    assert.deepEqual(checkSpecLeakage(dir, {}, { scanAll: true }), []);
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
      "openspec/changes/active/specs/orders/spec.md",
      "# Orders\n\nAn Order is confirmed once Payment is authorized by Customer.\n"
    );
    assert.deepEqual(checkSpecLeakage(dir), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 5. Incremental scoping (ISS-0021-FEATURE#3 Option B)
{
  const dir = makeTempDir();
  try {
    writeFile(dir, "openspec/specs/legacy/spec.md", "# Legacy\n\nUses HTTP and JSON.\n");
    writeFile(dir, "openspec/specs/touched/spec.md", "# Touched\n\nUses InvoiceService.\n");
    writeFile(dir, "openspec/changes/active/specs/orders/spec.md", "# Orders\n\nUses Order.\n");

    // Default skips pre-existing openspec/specs/ and checks active change delta specs only
    assert.deepEqual(checkSpecLeakage(dir), []);

    // Explicit changedFiles checks strictly those matching English spec.md files
    const scoped = checkSpecLeakage(dir, {}, {
      changedFiles: ["openspec/specs/touched/spec.md", "openspec/specs/legacy/spec.ja.md"],
    });
    assert.equal(scoped.length, 1, JSON.stringify(scoped));
    assert.ok(scoped[0].includes("openspec/specs/touched/spec.md:3"));
    assert.ok(scoped[0].includes("InvoiceService"));

    // Explicit changedFiles also matches directly placed change specs (specs/spec.md)
    writeFile(dir, "openspec/changes/active/specs/spec.md", "# Direct\n\nUses HTTP.\n");
    const directScoped = checkSpecLeakage(dir, {}, {
      changedFiles: ["openspec/changes/active/specs/spec.md"],
    });
    assert.equal(directScoped.length, 1, JSON.stringify(directScoped));
    assert.ok(directScoped[0].includes("openspec/changes/active/specs/spec.md:3"));
    assert.ok(directScoped[0].includes("HTTP"));

    // Explicit empty changedFiles checks nothing (even active change specs)
    assert.deepEqual(checkSpecLeakage(dir, {}, { changedFiles: [] }), []);

    // scanAll: true includes pre-existing openspec/specs/
    const allFindings = checkSpecLeakage(dir, {}, { scanAll: true });
    assert.ok(allFindings.some((f) => f.includes("openspec/specs/legacy/spec.md")));
    assert.ok(allFindings.some((f) => f.includes("openspec/specs/touched/spec.md")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. loadProjectConfig parses and validates specLeakage
{
  const dir = makeTempDir();
  try {
    writeFile(dir, "ai-ddd.config.json", JSON.stringify({ schemaVersion: 2 }));
    const def = loadProjectConfig(dir);
    assert.equal(def.error, null);
    assert.deepEqual(def.config.specLeakage, {
      enabled: true,
      allowlist: [],
      denylist: [],
    });

    writeFile(
      dir,
      "ai-ddd.config.json",
      JSON.stringify({
        schemaVersion: 2,
        specLeakage: { enabled: false, allowlist: ["JSON"], denylist: ["AcmeInternal"] },
      })
    );
    const custom = loadProjectConfig(dir);
    assert.equal(custom.error, null);
    assert.deepEqual(custom.config.specLeakage, {
      enabled: false,
      allowlist: ["JSON"],
      denylist: ["AcmeInternal"],
    });

    for (const bad of [
      [],
      { enabled: "false" },
      { allowlist: "JSON" },
      { denylist: [123] },
    ]) {
      writeFile(dir, "ai-ddd.config.json", JSON.stringify({ specLeakage: bad }));
      const invalid = loadProjectConfig(dir);
      assert.equal(invalid.config, null);
      assert.match(invalid.error, /specLeakage/);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log("PASS: spec leakage detector tests");
