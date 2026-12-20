import fs from "node:fs";
import path from "node:path";

export const DEFAULT_LEAKAGE_RULES = [
  { name: "error-code", regex: /\b(?:ERR|E)_[A-Z0-9_]+\b/g },
  { name: "arch-role", regex: /\b(?:Controller|Repository|Mapper|Gateway|DTO)\b/g },
  {
    name: "tech-term",
    regex:
      /\b(?:SELECT|INSERT|UPDATE|DELETE|HTTP|HTTPS|JSON|YAML|SQL|Playwright|React|Vue|Angular|Express|FastAPI|PostgreSQL|MySQL|Redis|Docker)\b/g,
  },
];

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function walkSpecMd(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "archive" || entry.name === "i18n") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSpecMd(full, results);
    } else if (entry.isFile() && entry.name === "spec.md") {
      // English base only (ISS-0021-FEATURE#2 Option A): ignores spec.ja.md etc.
      results.push(full);
    }
  }
  return results;
}

export function findSpecFiles(targetDir) {
  const root = path.resolve(targetDir);
  const files = [];
  const mainSpecs = path.join(root, "openspec", "specs");
  walkSpecMd(mainSpecs, files);

  const changesDir = path.join(root, "openspec", "changes");
  if (fs.existsSync(changesDir)) {
    for (const entry of fs.readdirSync(changesDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === "archive") continue;
      walkSpecMd(path.join(changesDir, entry.name, "specs"), files);
    }
  }
  return files.sort();
}

export function checkSpecLeakage(targetDir, cfg = {}) {
  if (cfg && cfg.enabled === false) return [];
  const root = path.resolve(targetDir);
  const allowlist = new Set(Array.isArray(cfg?.allowlist) ? cfg.allowlist : []);
  const denylist = Array.isArray(cfg?.denylist) ? cfg.denylist.filter(Boolean) : [];
  const rules = [
    ...DEFAULT_LEAKAGE_RULES,
    ...denylist.map((term) => ({
      name: "denylist",
      regex: new RegExp(`\\b${escapeRegExp(term)}\\b`, "g"),
    })),
  ];

  const findings = [];
  for (const filePath of findSpecFiles(root)) {
    const rel = path.relative(root, filePath).replace(/\\/g, "/");
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const rule of rules) {
        const rx = new RegExp(rule.regex.source, rule.regex.flags);
        let match;
        while ((match = rx.exec(line)) !== null) {
          const term = match[0];
          if (allowlist.has(term)) continue;
          findings.push(
            `[Spec Leakage] ${rel}:${i + 1} '${term}' (${rule.name})`
          );
        }
      }
    }
  }
  return findings;
}
