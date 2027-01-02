import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const EXAMPLES = ["typescript", "python", "go", "rust"];
const TOOL_BASES = [
  ".agents/skills",
  ".claude/skills",
  ".github/skills",
  ".hermes/skills",
];
const PLATFORM_SKILLS = ["ddd-workflow", "loop-hotl", "loop-hootl"];
const ROOT_LOOP_SKILLS = ["loop-hotl", "loop-hootl"];

function listFiles(dir, base = dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listFiles(full, base, results);
    } else {
      results.push(path.relative(base, full).replace(/\\/g, "/"));
    }
  }
  return results.sort();
}

const rootSchemaDir = path.join(ROOT, "schemas", "ddd-driven");
const rootSchemaFiles = listFiles(rootSchemaDir);
const rootSkillContents = new Map(
  PLATFORM_SKILLS.map((skill) => [
    skill,
    fs.readFileSync(path.join(ROOT, "skills", skill, "SKILL.md"), "utf8").replace(/\r\n/g, "\n"),
  ])
);

const drifts = [];

// Verify root copies of loop-hotl / loop-hootl skills stay in sync with skills/<name>/SKILL.md
for (const skill of ROOT_LOOP_SKILLS) {
  const canonical = rootSkillContents.get(skill);
  for (const base of TOOL_BASES) {
    const relSkill = `${base}/${skill}/SKILL.md`;
    const dst = path.join(ROOT, relSkill);
    if (!fs.existsSync(dst)) {
      drifts.push(`Missing root skill file: ${relSkill} (master: skills/${skill}/SKILL.md)`);
      continue;
    }
    const b = fs.readFileSync(dst, "utf8").replace(/\r\n/g, "\n");
    if (b !== canonical) {
      drifts.push(`Root skill drift: ${relSkill} differs from skills/${skill}/SKILL.md`);
    }
  }
}

for (const ex of EXAMPLES) {
  const exDir = path.join(ROOT, "examples", ex);
  if (!fs.existsSync(exDir)) continue;

  const exSchemaDir = path.join(exDir, "openspec", "schemas", "ddd-driven");
  const exSchemaFiles = fs.existsSync(exSchemaDir) ? listFiles(exSchemaDir) : [];

  for (const rel of rootSchemaFiles) {
    const src = path.join(rootSchemaDir, rel);
    const dst = path.join(exSchemaDir, rel);
    if (!fs.existsSync(dst)) {
      drifts.push(`Missing schema file in ${ex}: openspec/schemas/ddd-driven/${rel} (master: schemas/ddd-driven/${rel})`);
      continue;
    }
    const a = fs.readFileSync(src, "utf8").replace(/\r\n/g, "\n");
    const b = fs.readFileSync(dst, "utf8").replace(/\r\n/g, "\n");
    if (a !== b) {
      drifts.push(`Schema drift in ${ex}: openspec/schemas/ddd-driven/${rel} differs from schemas/ddd-driven/${rel}`);
    }
  }
  for (const rel of exSchemaFiles) {
    if (!rootSchemaFiles.includes(rel)) {
      drifts.push(`Extra schema file in ${ex}: openspec/schemas/ddd-driven/${rel} not in schemas/ddd-driven/`);
    }
  }

  for (const skill of PLATFORM_SKILLS) {
    const canonical = rootSkillContents.get(skill);
    for (const base of TOOL_BASES) {
      const relSkill = `${base}/${skill}/SKILL.md`;
      const dst = path.join(exDir, relSkill);
      if (!fs.existsSync(dst)) {
        drifts.push(`Missing skill file in ${ex}: ${relSkill} (master: skills/${skill}/SKILL.md)`);
        continue;
      }
      const b = fs.readFileSync(dst, "utf8").replace(/\r\n/g, "\n");
      if (b !== canonical) {
        drifts.push(`Skill drift in ${ex}: ${relSkill} differs from skills/${skill}/SKILL.md`);
      }
    }
  }

  // Generated openspec/config.yaml: rule scalars must be quoted so the openspec
  // CLI parses rules.* as string arrays rather than mappings.
  const configPath = path.join(exDir, "openspec", "config.yaml");
  if (!fs.existsSync(configPath)) {
    drifts.push(`Missing config file in ${ex}: openspec/config.yaml`);
    continue;
  }
  const configText = fs.readFileSync(configPath, "utf8");
  const lines = configText.split("\n");
  const rulesStart = lines.findIndex((line) => /^rules:/.test(line));
  let rulesEnd = lines.length;
  if (rulesStart !== -1) {
    for (let i = rulesStart + 1; i < lines.length; i += 1) {
      if (/^[A-Za-z]/.test(lines[i])) {
        rulesEnd = i;
        break;
      }
    }
  }
  if (rulesStart === -1) {
    drifts.push(`Missing rules section in ${ex}: openspec/config.yaml`);
  } else {
    for (const line of lines.slice(rulesStart, rulesEnd)) {
      if (/^\s+- /.test(line) && !/^\s+- "/.test(line)) {
        drifts.push(`Unquoted rule scalar in ${ex}: openspec/config.yaml -> ${line.trim()}`);
      }
    }
  }
}

if (drifts.length > 0) {
  console.error("FAIL: Distributed copy drift detected:");
  for (const d of drifts) console.error("  -", d);
  process.exit(1);
}

console.log(`PASS: Zero drift across ${EXAMPLES.length} examples (schemas/ddd-driven & ${PLATFORM_SKILLS.join(", ")} skills).`);
