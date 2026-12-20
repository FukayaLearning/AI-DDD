import { execFileSync } from "node:child_process";
import path from "node:path";

export const DEFAULT_MAX_FILES = 50;
export const DEFAULT_MAX_LINES = 2000;

export function extractChangesFromPaths(paths) {
  const seen = new Set();
  for (const raw of paths) {
    const norm = String(raw || "").replace(/\\/g, "/");
    const activeMatch = /^openspec\/changes\/([^/]+)\//.exec(norm);
    if (activeMatch && activeMatch[1] !== "archive") {
      seen.add(activeMatch[1]);
      continue;
    }
    const archiveMatch = /^openspec\/changes\/archive\/([^/]+)\//.exec(norm);
    if (archiveMatch) {
      seen.add(`archive/${archiveMatch[1]}`);
    }
  }
  return [...seen].sort();
}

export function parseNumstat(output) {
  let files = 0;
  let addedLines = 0;
  let deletedLines = 0;
  const paths = [];
  for (const line of String(output || "").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const [addRaw, delRaw, ...rest] = parts;
    const filePath = rest.join("\t");
    files += 1;
    paths.push(filePath);
    if (/^\d+$/.test(addRaw)) addedLines += Number(addRaw);
    if (/^\d+$/.test(delRaw)) deletedLines += Number(delRaw);
  }
  return { files, addedLines, deletedLines, totalLines: addedLines + deletedLines, paths };
}

export function evaluatePrScope({
  files = 0,
  addedLines = 0,
  deletedLines = 0,
  changes = [],
  maxFiles = DEFAULT_MAX_FILES,
  maxLines = DEFAULT_MAX_LINES,
  allowMultiple = false,
  exceptionReason = "",
} = {}) {
  const totalLines = addedLines + deletedLines;
  const errors = [];
  const warnings = [];

  if (changes.length > 1) {
    const hasException = Boolean(allowMultiple) && String(exceptionReason || "").trim() !== "";
    if (!hasException) {
      errors.push(
        `[Multiple Changes] PR modifies ${changes.length} OpenSpec changes (${changes.join(", ")}); expected 1 change per PR (use review:exception label with a documented reason for exceptions)`
      );
    } else {
      warnings.push(
        `[Multiple Changes Exception] Allowing ${changes.length} OpenSpec changes (${changes.join(", ")}): ${String(exceptionReason).trim()}`
      );
    }
  }

  if (files > maxFiles) {
    warnings.push(
      `[PR Size Warning] Changed file count ${files} exceeds threshold ${maxFiles}`
    );
  }
  if (totalLines > maxLines) {
    warnings.push(
      `[PR Size Warning] Changed line count ${totalLines} exceeds threshold ${maxLines}`
    );
  }

  return {
    ok: errors.length === 0,
    files,
    addedLines,
    deletedLines,
    totalLines,
    maxFiles,
    maxLines,
    changes,
    errors,
    warnings,
  };
}

export function analyzePrScope({
  targetDir = ".",
  base = "origin/master",
  maxFiles = DEFAULT_MAX_FILES,
  maxLines = DEFAULT_MAX_LINES,
  allowMultiple = false,
  exceptionReason = "",
} = {}) {
  const root = path.resolve(targetDir);
  const output = execFileSync("git", ["-C", root, "diff", "--numstat", `${base}...HEAD`], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const stats = parseNumstat(output);
  const changes = extractChangesFromPaths(stats.paths);
  return evaluatePrScope({
    files: stats.files,
    addedLines: stats.addedLines,
    deletedLines: stats.deletedLines,
    changes,
    maxFiles,
    maxLines,
    allowMultiple,
    exceptionReason,
  });
}
