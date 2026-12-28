import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { VALID_DISTRIBUTIONS } from "./config.js";

const PLAYWRIGHT_CHROMIUM_SUBPATHS = [
  "chrome-headless-shell-linux64/chrome-headless-shell",
  "chrome-linux64/chrome",
  "chrome-linux/chrome",
  "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
  "chrome-win/chrome.exe",
];

export function findPlaywrightChromium({
  env = process.env,
  homeDir = os.homedir(),
  existsSync = fs.existsSync,
  readdirSync = fs.readdirSync,
} = {}) {
  const explicit = env?.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (explicit && existsSync(explicit)) {
    return explicit;
  }
  const candidates = [];
  if (env?.PLAYWRIGHT_BROWSERS_PATH && env.PLAYWRIGHT_BROWSERS_PATH !== "0") {
    candidates.push(env.PLAYWRIGHT_BROWSERS_PATH);
  }
  candidates.push(path.join(homeDir, ".cache", "ms-playwright"));
  candidates.push(path.join(homeDir, "Library", "Caches", "ms-playwright"));
  const cacheDirs = [...new Set(candidates)];

  for (const cacheDir of cacheDirs) {
    if (!existsSync(cacheDir)) continue;
    let entries;
    try {
      entries = readdirSync(cacheDir).slice().sort().reverse();
    } catch {
      continue;
    }
    for (const entry of entries) {
      for (const sub of PLAYWRIGHT_CHROMIUM_SUBPATHS) {
        const candidatePath = path.join(cacheDir, entry, sub);
        if (existsSync(candidatePath)) return candidatePath;
      }
    }
  }
  return null;
}

function defaultRunner(cmd, args) {
  return execFileSync(cmd, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function readDistribution(targetDir) {
  const absDir = path.resolve(targetDir);
  const cfgPath = path.join(absDir, "ai-ddd.config.json");
  if (fs.existsSync(cfgPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      const rawDist = parsed?.distribution ?? parsed?.project?.distribution;
      if (rawDist !== undefined && rawDist !== null) {
        return typeof rawDist === "string" ? rawDist.trim() : String(rawDist);
      }
    } catch {
      // fall through to openspec/config.yaml
    }
  }
  const openSpecCfgPath = path.join(absDir, "openspec", "config.yaml");
  if (fs.existsSync(openSpecCfgPath)) {
    try {
      const content = fs.readFileSync(openSpecCfgPath, "utf8");
      const match = content.match(/^\s*Distribution:\s*(\S+)/m);
      if (match) return match[1].trim();
    } catch {
      return null;
    }
  }
  return null;
}

function firstLine(text) {
  return String(text || "").split(/\r?\n/)[0].trim();
}

export function inspectToolchains({
  targetDir = ".",
  distribution = undefined,
  requireAll = false,
  runner = defaultRunner,
  playwrightFinder = undefined,
  env = process.env,
} = {}) {
  if (
    distribution !== undefined &&
    distribution !== null &&
    (typeof distribution !== "string" || !VALID_DISTRIBUTIONS.has(distribution))
  ) {
    throw new Error(
      `Unsupported distribution '${distribution}'. Expected: docker, binary, library`
    );
  }
  const resolvedDist = distribution ?? readDistribution(targetDir);
  if (resolvedDist !== null && !VALID_DISTRIBUTIONS.has(resolvedDist)) {
    throw new Error(
      `Unsupported distribution '${resolvedDist}'. Expected: docker, binary, library`
    );
  }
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

  const chromiumExe = playwrightFinder ? playwrightFinder() : findPlaywrightChromium({ env });
  if (chromiumExe) {
    let version = chromiumExe;
    try {
      const detected = firstLine(runner(chromiumExe, ["--version"]));
      if (detected) version = detected;
    } catch {
      // fall back to executable path when --version is unsupported
    }
    tools.push({
      id: "playwright",
      name: "Playwright (Chromium)",
      required: true,
      available: true,
      command: chromiumExe,
      version,
    });
  } else {
    tools.push({
      id: "playwright",
      name: "Playwright (Chromium)",
      required: true,
      available: false,
      command: "playwright-chromium",
      version: null,
      missingDetail:
        "Playwright Chromium not found (set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH or run 'npx playwright install chromium')",
    });
  }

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
    const detail = tool.available
      ? tool.version
      : tool.missingDetail || `${tool.command} not found`;
    lines.push(`  [${tag}] ${tool.name} (${req}): ${detail}`);
  }
  return lines.join("\n");
}
