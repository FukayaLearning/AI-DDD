import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { inspectToolchains } from "./doctor.js";

const VERIFY_TASK_RE = /^- \[([ xX])\] (\d+(?:\.\d+)+) \[verify\]/gm;
const REQUIRED_LABELS = ["Task:", "Commit:", "Files:", "Result:"];
const REQUIRED_INDEX_HEADERS = ["Task", "Commit", "Files", "Evidence path", "Result"];
const SHA_RE = /\b([0-9a-fA-F]{7,40})\b/;
const EXIT_CODE_RE = /^EXIT_CODE=(\d+)\s*$/m;
const LOCALE_SIBLING_RE = /\.[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*\.md$/;

const TOOLCHAIN_PATTERNS = [
  { id: "docker", regex: /\bdocker\b/ },
  { id: "go", regex: /(?:^|\s|&&|\|)go\s+(?:test|build|vet|run)\b/m },
  { id: "rust", regex: /\bcargo\b/ },
  { id: "python", regex: /\b(?:python3?|pytest)\b/ },
];

function hasLabel(content, label) {
  return new RegExp(`^\\s*(?:[-*]\\s*)?${label}`, "m").test(content);
}

function cleanEntry(raw) {
  return String(raw || "")
    .trim()
    .replace(/^`([^`]+)`$/, "$1")
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .trim();
}

function splitSingleLineList(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return [];
  return trimmed
    .split(",")
    .map((part) => cleanEntry(part))
    .filter(Boolean);
}

function parseLabelBlock(lines, labelName) {
  const headerRe = new RegExp(`^\\s*(?:[-*]\\s*)?${labelName}:\\s*(.*)$`);
  const anyLabelRe = /^\s*(?:[-*]\s*)?[A-Za-z][A-Za-z0-9 -]*:\s*/;
  let value = "";
  const items = [];
  let found = false;

  for (let i = 0; i < lines.length; i++) {
    const match = headerRe.exec(lines[i]);
    if (!match) continue;
    found = true;
    const inline = match[1].trim();
    if (inline) {
      value = inline;
      items.push(...splitSingleLineList(inline));
    }
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j];
      if (!next.trim()) continue;
      const bulletMatch = /^\s+[-*]\s+(.*)$/.exec(next);
      if (bulletMatch) {
        const cleaned = cleanEntry(bulletMatch[1]);
        if (cleaned) items.push(cleaned);
        continue;
      }
      if (anyLabelRe.test(next) || /^#/.test(next)) break;
      break;
    }
    break;
  }

  return { found, value, items: [...new Set(items)] };
}

export function parseEvidenceReadme(content) {
  const lines = String(content || "").split(/\r?\n/);
  const taskBlock = parseLabelBlock(lines, "Task");
  const commitBlock = parseLabelBlock(lines, "Commit");
  const filesBlock = parseLabelBlock(lines, "Files");
  const resultBlock = parseLabelBlock(lines, "Result");
  const allowBlock = parseLabelBlock(lines, "Allow-Modified");
  const shaMatch = SHA_RE.exec(commitBlock.value);

  return {
    task: taskBlock.value,
    commit: shaMatch ? shaMatch[1] : commitBlock.value,
    commitRaw: commitBlock.value,
    files: filesBlock.items,
    result: resultBlock.value,
    allowModified: allowBlock.items,
    labelsPresent: {
      "Task:": taskBlock.found,
      "Commit:": commitBlock.found,
      "Files:": filesBlock.found,
      "Result:": resultBlock.found,
    },
  };
}

export function isExcludedFromStaleness(relPath) {
  const posix = String(relPath || "").replace(/\\/g, "/").replace(/^\.\//, "");
  if (!posix) return true;
  if (/^openspec\/changes\/[^/]+\/evidence\//.test(posix)) return true;
  if (posix.startsWith("openspec/changes/archive/")) return true;
  if (posix.split("/").includes("i18n")) return true;
  if (LOCALE_SIBLING_RE.test(posix)) return true;
  if (/^docs\/roadmap(?:\.[a-zA-Z0-9-]+)?\.md$/.test(posix)) return true;
  if (/^openspec\/changes\/[^/]+\/tasks\.md$/.test(posix)) return true;
  if (posix.startsWith("docs/loops/")) return true;
  if (/^docs\/issues\/[^/]+\.md$/.test(posix)) return true;
  return false;
}

function isInsideGitRepo(root) {
  try {
    execFileSync("git", ["-C", root, "rev-parse", "--is-inside-work-tree"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    return true;
  } catch {
    return false;
  }
}

function isAncestorOfHead(root, commit) {
  try {
    execFileSync("git", ["-C", root, "merge-base", "--is-ancestor", commit, "HEAD"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    return true;
  } catch {
    return false;
  }
}

function getModifiedSinceCommit(root, commit) {
  const changed = new Set();
  const committedDiff = execFileSync("git", ["-C", root, "diff", "--name-only", `${commit}..HEAD`], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const line of committedDiff.split(/\r?\n/)) {
    const clean = cleanEntry(line);
    if (clean) changed.add(clean);
  }
  const workingDiff = execFileSync("git", ["-C", root, "diff", "--name-only", "HEAD"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const line of workingDiff.split(/\r?\n/)) {
    const clean = cleanEntry(line);
    if (clean) changed.add(clean);
  }
  return changed;
}

function parseExpectedExitCode(resultText) {
  const match = EXIT_CODE_RE.exec(String(resultText || ""));
  return match ? Number(match[1]) : null;
}

function detectMissingToolchains(scriptText, doctorCache) {
  const missing = [];
  for (const spec of TOOLCHAIN_PATTERNS) {
    if (!spec.regex.test(scriptText)) continue;
    const tool = doctorCache.tools.find((t) => t.id === spec.id);
    if (tool && !tool.available) {
      missing.push(tool.name || spec.id);
    }
  }
  return missing;
}

function checkIndexCoverage(changeDir, taskIds) {
  const indexPath = path.join(changeDir, "evidence", "index.md");
  const errors = [];
  if (!fs.existsSync(indexPath)) {
    errors.push(
      `Missing evidence/index.md (run 'ai-ddd evidence --index --change ${path.basename(changeDir)}')`
    );
    return errors;
  }
  const text = fs.readFileSync(indexPath, "utf8");
  for (const header of REQUIRED_INDEX_HEADERS) {
    if (!new RegExp(`\\|\\s*${header}\\s*\\|`).test(text)) {
      errors.push(`Missing '${header}' column in evidence/index.md`);
    }
  }
  for (const taskId of taskIds) {
    const rowRe = new RegExp(`^\\|\\s*\`?${taskId.replace(/\./g, "\\.")}\`?\\s*\\|`, "m");
    if (!rowRe.test(text)) {
      errors.push(`Task '${taskId}' missing from evidence/index.md`);
    }
  }
  return errors;
}

function checkTask(root, changeName, changeDir, taskId, { inGit, reproduce, doctorCache, skippedReproduce }) {
  const evidenceDir = path.join(changeDir, "evidence", taskId);
  const readmePath = path.join(evidenceDir, "README.md");
  const checkPath = path.join(evidenceDir, "check.sh");
  const resultPath = path.join(evidenceDir, "result.txt");
  const reviewPath = path.join(evidenceDir, "review.md");
  const errors = [];
  let parsed = null;

  if (!fs.existsSync(readmePath)) {
    errors.push(`Missing README.md at ${path.relative(changeDir, readmePath)}`);
  } else {
    const content = fs.readFileSync(readmePath, "utf8");
    for (const label of REQUIRED_LABELS) {
      if (!hasLabel(content, label)) {
        errors.push(`Missing ${label} label in ${path.relative(changeDir, readmePath)}`);
      }
    }
    parsed = parseEvidenceReadme(content);

    if (inGit && parsed.commit && SHA_RE.test(parsed.commit)) {
      if (!isAncestorOfHead(root, parsed.commit)) {
        errors.push(
          `[Stale Evidence Commit] task=${taskId} file=${path.relative(root, readmePath).replace(/\\/g, "/")} expected=ancestor-of-HEAD actual=${parsed.commit}`
        );
      } else if (parsed.files.length > 0) {
        const allowSet = new Set(parsed.allowModified.map((f) => cleanEntry(f)));
        const modified = getModifiedSinceCommit(root, parsed.commit);
        for (const targetFile of parsed.files) {
          const norm = cleanEntry(targetFile);
          if (!norm || isExcludedFromStaleness(norm) || allowSet.has(norm)) continue;
          if (modified.has(norm)) {
            errors.push(
              `[Stale Evidence File] task=${taskId} file=${norm} expected=unchanged-since-${parsed.commit} actual=modified-at-HEAD`
            );
          }
        }
      }
    }
  }

  const hasExecutableEvidence = fs.existsSync(checkPath) && fs.existsSync(resultPath);
  const hasReviewEvidence = fs.existsSync(reviewPath);
  if (!hasExecutableEvidence && !hasReviewEvidence) {
    errors.push(
      `Missing evidence: need check.sh + result.txt or review.md at ${path.relative(changeDir, evidenceDir)}`
    );
  }

  if (reproduce && hasExecutableEvidence) {
    const scriptText = fs.readFileSync(checkPath, "utf8");
    const resultText = fs.readFileSync(resultPath, "utf8");
    const expectedExit = parseExpectedExitCode(resultText);
    const relScript = path.relative(root, checkPath).replace(/\\/g, "/");
    const missingTools = detectMissingToolchains(scriptText, doctorCache);
    if (missingTools.length > 0) {
      skippedReproduce.push({
        change: changeName,
        taskId,
        script: relScript,
        reason: `Missing optional toolchain(s): ${missingTools.join(", ")}`,
      });
    } else if (expectedExit === null) {
      errors.push(
        `[Missing Exit Code] task=${taskId} file=${path.relative(root, resultPath).replace(/\\/g, "/")} expected=EXIT_CODE=<n> actual=missing`
      );
    } else {
      const exec = spawnSync("sh", [relScript], {
        cwd: root,
        encoding: "utf8",
      });
      const actualExit = exec.status ?? 1;
      if (actualExit !== expectedExit) {
        errors.push(
          `[Evidence Reproduce Mismatch] task=${taskId} file=${relScript} expected=EXIT_CODE=${expectedExit} actual=EXIT_CODE=${actualExit}`
        );
      }
    }
  }

  return {
    id: taskId,
    evidencePath: path.relative(changeDir, evidenceDir),
    ok: errors.length === 0,
    errors,
    parsed,
  };
}

function listActiveChanges(changesDir) {
  if (!fs.existsSync(changesDir)) return [];
  return fs
    .readdirSync(changesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "archive")
    .map((entry) => ({ name: entry.name, dir: path.join(changesDir, entry.name) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function escapeCell(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim() || "-";
}

export function generateEvidenceIndex(targetDir = ".", changeName, { write = true } = {}) {
  const root = path.resolve(targetDir);
  const cleanName = String(changeName || "").trim();
  if (!cleanName) {
    throw new Error("Missing required --change <name> for evidence --index");
  }
  const changeDir = path.join(root, "openspec", "changes", cleanName);
  if (!fs.existsSync(changeDir) || !fs.statSync(changeDir).isDirectory()) {
    throw new Error(`Change not found: ${cleanName}`);
  }
  const tasksPath = path.join(changeDir, "tasks.md");
  const rows = [];
  if (fs.existsSync(tasksPath)) {
    const tasksText = fs.readFileSync(tasksPath, "utf8");
    for (const match of tasksText.matchAll(VERIFY_TASK_RE)) {
      if (match[1].toLowerCase() !== "x") continue;
      const taskId = match[2];
      const readmePath = path.join(changeDir, "evidence", taskId, "README.md");
      if (!fs.existsSync(readmePath)) {
        rows.push({
          taskId,
          commit: "-",
          files: "-",
          evidencePath: `\`./${taskId}/\``,
          result: "MISSING",
        });
        continue;
      }
      const parsed = parseEvidenceReadme(fs.readFileSync(readmePath, "utf8"));
      rows.push({
        taskId,
        commit: parsed.commit ? `\`${parsed.commit}\`` : "-",
        files: parsed.files.length > 0 ? parsed.files.map((f) => `\`${f}\``).join(", ") : "-",
        evidencePath: `[./${taskId}/README.md](./${taskId}/README.md)`,
        result: parsed.result || "-",
      });
    }
  }

  const lines = [
    `# Evidence Index: ${cleanName}`,
    "",
    "| Task | Commit | Files | Evidence path | Result |",
    "| :--- | :--- | :--- | :--- | :--- |",
  ];
  for (const row of rows) {
    lines.push(
      `| ${escapeCell(row.taskId)} | ${escapeCell(row.commit)} | ${escapeCell(row.files)} | ${row.evidencePath} | ${escapeCell(row.result)} |`
    );
  }
  lines.push("");
  const markdown = lines.join("\n");
  const indexPath = path.join(changeDir, "evidence", "index.md");
  if (write) {
    fs.mkdirSync(path.dirname(indexPath), { recursive: true });
    fs.writeFileSync(indexPath, markdown, "utf8");
  }
  return { ok: true, change: cleanName, indexPath, count: rows.length, markdown };
}

export function verifyEvidence(targetDir = ".", options = {}) {
  const root = path.resolve(targetDir);
  const changesDir = path.join(root, "openspec", "changes");
  const errors = [];
  const changes = [];
  const skippedReproduce = [];
  const reproduce = Boolean(options.reproduce);

  let changeDirs;
  if (options.change) {
    const dir = path.join(changesDir, options.change);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      return {
        ok: false,
        target: root,
        changes: [],
        skippedReproduce: [],
        summary: { changes: 0, tasks: 0, verified: 0 },
        errors: [`Change not found: ${options.change}`],
      };
    }
    changeDirs = [{ name: options.change, dir }];
  } else {
    changeDirs = listActiveChanges(changesDir);
  }

  const inGit = isInsideGitRepo(root);
  const doctorCache = reproduce ? inspectToolchains({ targetDir: root }) : { tools: [] };

  for (const { name, dir } of changeDirs) {
    const tasksPath = path.join(dir, "tasks.md");
    if (!fs.existsSync(tasksPath)) continue;

    const tasksText = fs.readFileSync(tasksPath, "utf8");
    const tasks = [];
    for (const match of tasksText.matchAll(VERIFY_TASK_RE)) {
      const done = match[1].toLowerCase() === "x";
      if (!done) continue;
      const taskId = match[2];
      const task = checkTask(root, name, dir, taskId, {
        inGit,
        reproduce,
        doctorCache,
        skippedReproduce,
      });
      tasks.push(task);
      for (const err of task.errors) {
        errors.push(`[${name}/${taskId}] ${err}`);
      }
    }

    if (tasks.length > 0) {
      const indexErrors = checkIndexCoverage(
        dir,
        tasks.map((t) => t.id)
      );
      for (const err of indexErrors) {
        errors.push(`[${name}/index] ${err}`);
      }
    }

    changes.push({ name, tasks });
  }

  const taskCount = changes.reduce((sum, change) => sum + change.tasks.length, 0);
  const verified = changes.reduce(
    (sum, change) => sum + change.tasks.filter((task) => task.ok).length,
    0
  );
  const skipped = !options.change && changeDirs.length === 0;

  return {
    ok: errors.length === 0,
    skipped,
    target: root,
    changes,
    skippedReproduce,
    summary: { changes: changes.length, tasks: taskCount, verified },
    errors,
  };
}
