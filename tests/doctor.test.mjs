import assert from "node:assert/strict";
import { formatDoctorReport, inspectToolchains } from "../src/doctor.js";

function makeRunner(available) {
  return (cmd) => {
    if (cmd in available) return available[cmd];
    throw new Error(`${cmd}: not found`);
  };
}

// 1. Warn mode returns ok: true even when required toolchains are missing
{
  const report = inspectToolchains({
    runner: makeRunner({ node: "v22.0.0" }),
    requireAll: false,
  });
  assert.equal(report.ok, true);
  assert.deepEqual(report.missingRequired, ["go", "python", "rust"]);
  assert.ok(report.missingOptional.includes("docker"));
  assert.ok(formatDoctorReport(report).includes("[MISSING] Go"));
}

// 2. --require-all fails when required toolchains are missing
{
  const report = inspectToolchains({
    runner: makeRunner({ node: "v22.0.0", python3: "Python 3.12", cargo: "cargo 1.80" }),
    requireAll: true,
  });
  assert.equal(report.ok, false);
  assert.deepEqual(report.missingRequired, ["go"]);
}

// 3. Docker is required only when distribution is 'docker'
{
  const base = { node: "v22.0.0", go: "go1.22", python3: "Python 3.12", cargo: "cargo 1.80" };
  const libReport = inspectToolchains({
    runner: makeRunner(base),
    distribution: "library",
    requireAll: true,
  });
  assert.equal(libReport.ok, true);
  assert.deepEqual(libReport.missingRequired, []);

  const dockerReport = inspectToolchains({
    runner: makeRunner(base),
    distribution: "docker",
    requireAll: true,
  });
  assert.equal(dockerReport.ok, false);
  assert.deepEqual(dockerReport.missingRequired, ["docker"]);
}

console.log("PASS: doctor toolchain inspection tests");
