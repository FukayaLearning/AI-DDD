import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatDoctorReport, inspectToolchains } from "../src/doctor.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const requireAll = process.argv.includes("--require-all");

console.log("=== 0. Toolchain Check ===");
const doctorReport = inspectToolchains({ targetDir: ROOT, requireAll });
console.log(formatDoctorReport(doctorReport));
if (doctorReport.missingRequired.length > 0) {
  const msg = `Missing required toolchains: ${doctorReport.missingRequired.join(", ")}`;
  if (requireAll) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  } else {
    console.warn(`WARN: ${msg} (pass --require-all in CI to fail)`);
  }
}

console.log("\n=== 1. CLI & Skeleton Tests ===");
execFileSync(process.execPath, [path.join(ROOT, "tests", "cli.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "governance.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "evidence.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "roadmap.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "post-merge.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "glossary.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "leakage.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "doctor.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "pr-scope.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "loop.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "git-policy.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "docs-links.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "provisional.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
execFileSync(process.execPath, [path.join(ROOT, "tests", "reviews.test.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});

const examplesDir = path.join(ROOT, "examples");
if (fs.existsSync(examplesDir)) {
  const langs = ["typescript", "python", "go", "rust"];
  for (const lang of langs) {
    const target = path.join(examplesDir, lang);
    if (!fs.existsSync(target)) continue;
    console.log(`\n=== 2. Verifying example: ${lang} ===`);
    execFileSync(process.execPath, [path.join(ROOT, "bin", "ai-ddd.js"), "verify", "--target", target], {
      cwd: ROOT,
      stdio: "inherit",
    });
    const runAll = path.join(target, "scripts", "run-all.sh");
    if (fs.existsSync(runAll)) {
      execFileSync("bash", [runAll], { cwd: target, stdio: "inherit" });
    }
  }
}
