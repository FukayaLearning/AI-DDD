import fs from "node:fs";
import path from "node:path";

const VERIFY_TASK_RE = /^- \[([ xX])\] (\d+(?:\.\d+)+) \[verify\]/gm;
const REQUIRED_LABELS = ["Task:", "Commit:", "Files:", "Result:"];

function hasLabel(content, label) {
  return new RegExp(`^\\s*(?:[-*]\\s*)?${label}`, "m").test(content);
}

function checkTask(changeDir, taskId) {
  const evidenceDir = path.join(changeDir, "evidence", taskId);
  const readmePath = path.join(evidenceDir, "README.md");
  const checkPath = path.join(evidenceDir, "check.sh");
  const resultPath = path.join(evidenceDir, "result.txt");
  const reviewPath = path.join(evidenceDir, "review.md");
  const errors = [];

  if (!fs.existsSync(readmePath)) {
    errors.push(`Missing README.md at ${path.relative(changeDir, readmePath)}`);
  } else {
    const content = fs.readFileSync(readmePath, "utf8");
    for (const label of REQUIRED_LABELS) {
      if (!hasLabel(content, label)) {
        errors.push(`Missing ${label} label in ${path.relative(changeDir, readmePath)}`);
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

  return {
    id: taskId,
    evidencePath: path.relative(changeDir, evidenceDir),
    ok: errors.length === 0,
    errors,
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

export function verifyEvidence(targetDir = ".", options = {}) {
  const root = path.resolve(targetDir);
  const changesDir = path.join(root, "openspec", "changes");
  const errors = [];
  const changes = [];

  let changeDirs;
  if (options.change) {
    const dir = path.join(changesDir, options.change);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      return {
        ok: false,
        target: root,
        changes: [],
        summary: { changes: 0, tasks: 0, verified: 0 },
        errors: [`Change not found: ${options.change}`],
      };
    }
    changeDirs = [{ name: options.change, dir }];
  } else {
    changeDirs = listActiveChanges(changesDir);
  }

  for (const { name, dir } of changeDirs) {
    const tasksPath = path.join(dir, "tasks.md");
    if (!fs.existsSync(tasksPath)) continue;

    const tasksText = fs.readFileSync(tasksPath, "utf8");
    const tasks = [];
    for (const match of tasksText.matchAll(VERIFY_TASK_RE)) {
      const done = match[1].toLowerCase() === "x";
      if (!done) continue;
      const taskId = match[2];
      const task = checkTask(dir, taskId);
      tasks.push(task);
      for (const err of task.errors) {
        errors.push(`[${name}/${taskId}] ${err}`);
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
    summary: { changes: changes.length, tasks: taskCount, verified },
    errors,
  };
}
