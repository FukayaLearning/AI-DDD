import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function defaultRunner(cmd, args) {
  return execFileSync(cmd, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function readDistribution(targetDir) {
  const cfgPath = path.join(path.resolve(targetDir), "ai-ddd.config.json");
  if (!fs.existsSync(cfgPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    return parsed?.distribution || parsed?.project?.distribution || null;
  } catch {
    return null;
  }
}

function firstLine(text) {
  return String(text || "").split(/\r?\n/)[0].trim();
}

export function inspectToolchains({
  targetDir = ".",
  distribution = undefined,
  requireAll = false,
  runner = defaultRunner,
} = {}) {
  const resolvedDist = distribution ?? readDistribution(targetDir);
  const dockerRequired = resolvedDist === "docker";

  const specs = [
    { id: "node", name: "Node.js", required: true, probes: [["node", ["--version"]]] },
    { id: "go", name: "Go", required: true, probes: [["go", ["version"]]] },
    {
      id: "python",
      name: "Python",
      required: true,
      probes: [
        ["python3", ["--version"]],
        ["python", ["--version"]],
      ],
    },
    { id: "rust", name: "Rust (cargo)", required: true, probes: [["cargo", ["--version"]]] },
    {
      id: "docker",
      name: "Docker",
      required: dockerRequired,
      probes: [["docker", ["--version"]]],
    },
    {
      id: "playwright",
      name: "Playwright",
      required: false,
      probes: [["npx", ["--no-install", "playwright", "--version"]]],
    },
  ];

  const tools = specs.map((spec) => {
    for (const [cmd, args] of spec.probes) {
      try {
        const version = firstLine(runner(cmd, args));
        return {
          id: spec.id,
          name: spec.name,
          required: spec.required,
          available: true,
          command: cmd,
          version,
        };
      } catch {
        // try next probe
      }
    }
    return {
      id: spec.id,
      name: spec.name,
      required: spec.required,
      available: false,
      command: spec.probes[0][0],
      version: null,
    };
  });

  const missingRequired = tools.filter((t) => t.required && !t.available);
  const missingOptional = tools.filter((t) => !t.required && !t.available);
  const ok = requireAll ? missingRequired.length === 0 : true;

  return {
    ok,
    requireAll,
    distribution: resolvedDist,
    tools,
    missingRequired: missingRequired.map((t) => t.id),
    missingOptional: missingOptional.map((t) => t.id),
  };
}

export function formatDoctorReport(report) {
  const lines = [
    `Toolchain report (distribution=${report.distribution || "unspecified"}, requireAll=${report.requireAll}):`,
  ];
  for (const tool of report.tools) {
    const tag = tool.available ? "OK" : tool.required ? "MISSING" : "WARN";
    const req = tool.required ? "required" : "optional";
    const detail = tool.available ? tool.version : `${tool.command} not found`;
    lines.push(`  [${tag}] ${tool.name} (${req}): ${detail}`);
  }
  return lines.join("\n");
}
