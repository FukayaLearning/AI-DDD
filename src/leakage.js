import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const DEFAULT_LEAKAGE_RULES = [
  { name: "error-code", regex: /\b(?:ERR|E)_[A-Z0-9_]+\b/g },
  { name: "arch-role", regex: /\b(?:Controller|Repository|Mapper|Gateway|DTO)\b/g },
  {
    name: "internal-class",
    regex:
      /\b[A-Z][a-zA-Z0-9]*(?:Service|Impl|Handler|Manager|Helper|Util|Utils|Factory|Builder|Adapter|Client|Dao|DAO|Dto|DTO|Entity|Model|Request|Response|Exception|Error|Validator|Processor|Provider|Resolver|Serializer|Deserializer|Store|Cache|Queue|Worker)\b/g,
  },
  {
    name: "tech-term",
    regex:
      /\b(?:SELECT|INSERT|UPDATE|DELETE|HTTP|HTTPS|JSON|YAML|SQL|Playwright|React|Vue|Angular|Express|FastAPI|PostgreSQL|MySQL|Redis|Docker)\b/g,
  },
  {
    name: "env-access",
    regex: /\b(?:process\.env\.[A-Z0-9_]+|os\.environ\b|os\.getenv\b|os\.Getenv\b|env::var\b)/g,
  },
];

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toPosixRel(root, filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(root, filePath);
  return path.relative(root, abs).replace(/\\/g, "/");
}

export function isEnglishSpecPath(relPath) {
  const posix = String(relPath).replace(/\\/g, "/").replace(/^\.\//, "");
  if (posix.split("/").includes("i18n") || posix.split("/").includes("archive")) {
    return false;
  }
  if (!posix.endsWith("/spec.md")) {
    return false;
  }
  if (posix.startsWith("openspec/specs/")) {
    return true;
  }
  if (/^openspec\/changes\/[^/]+\/specs\/(?:.+\/)?spec\.md$/.test(posix)) {
    return true;
  }
  return false;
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

function getChangedFilesFromGit(root, base) {
  const runGit = (args) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

  const files = new Set();
  if (base) {
    for (const f of runGit(["diff", "--name-only", "--diff-filter=ACMR", `${base}...HEAD`])) {
      files.add(f);
    }
  }
  for (const f of runGit(["diff", "--name-only", "--diff-filter=ACMR", "HEAD"])) {
    files.add(f);
  }
  for (const f of runGit(["ls-files", "--others", "--exclude-standard"])) {
    files.add(f);
  }
  return [...files];
}

export function findSpecFiles(targetDir, options = {}) {
  const root = path.resolve(targetDir);

  if (options.changedFiles !== undefined) {
    const unique = new Set();
    for (const entry of options.changedFiles) {
      const rel = toPosixRel(root, entry);
      if (!isEnglishSpecPath(rel)) continue;
      const abs = path.resolve(root, rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        unique.add(abs);
      }
    }
    return [...unique].sort();
  }

  if (options.base) {
    const changed = getChangedFilesFromGit(root, options.base);
    return findSpecFiles(root, { changedFiles: changed });
  }

  const files = [];
  if (options.scanAll === true) {
    walkSpecMd(path.join(root, "openspec", "specs"), files);
  }

  // Incremental adoption (ISS-0021-FEATURE#3 Option B): by default scan only
  // active change delta specs so unrelated existing openspec/specs files are not flagged.
  const changesDir = path.join(root, "openspec", "changes");
  if (fs.existsSync(changesDir)) {
    for (const entry of fs.readdirSync(changesDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === "archive") continue;
      walkSpecMd(path.join(changesDir, entry.name, "specs"), files);
    }
  }
  return [...new Set(files)].sort();
}

export function checkSpecLeakage(targetDir, cfg = {}, options = {}) {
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
  for (const filePath of findSpecFiles(root, options)) {
    const rel = path.relative(root, filePath).replace(/\\/g, "/");
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const seenOnLine = new Set();
      for (const rule of rules) {
        const rx = new RegExp(rule.regex.source, rule.regex.flags);
        let match;
        while ((match = rx.exec(line)) !== null) {
          const term = match[0];
          if (allowlist.has(term)) continue;
          const dedupKey = `${match.index}:${term}`;
          if (seenOnLine.has(dedupKey)) continue;
          seenOnLine.add(dedupKey);
          findings.push(`[Spec Leakage] ${rel}:${i + 1} '${term}' (${rule.name})`);
        }
      }
    }
  }
  return findings;
}
