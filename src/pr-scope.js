import { execFileSync } from "node:child_process";
import path from "node:path";

export const DEFAULT_MAX_FILES = 50;
export const DEFAULT_MAX_LINES = 2000;

export function validateThreshold(value, name) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
      const parsed = Number(trimmed);
      if (Number.isSafeInteger(parsed)) return parsed;
    }
    throw new Error(`Invalid ${name} '${value}': expected a non-negative integer`);
  }
  if (typeof value === "number") {
    if (Number.isSafeInteger(value) && value >= 0) return value;
    throw new Error(`Invalid ${name} '${value}': expected a non-negative integer`);
  }
  throw new Error(`Invalid ${name} '${value}': expected a non-negative integer`);
}

function expandGitRenamePath(filePath) {
  const braceMatch = /^(.*)\{([^{}]*)\s+=>\s+([^{}]*)\}(.*)$/.exec(filePath);
  if (braceMatch) {
    const [, prefix, oldMid, newMid, suffix] = braceMatch;
    const oldPath = `${prefix}${oldMid}${suffix}`.replace(/\/{2,}/g, "/").replace(/^\//, "");
    const newPath = `${prefix}${newMid}${suffix}`.replace(/\/{2,}/g, "/").replace(/^\//, "");
    return [oldPath, newPath].filter(Boolean);
  }
  const arrowIdx = filePath.indexOf(" => ");
  if (arrowIdx !== -1) {
    const oldPath = filePath.slice(0, arrowIdx);
    const newPath = filePath.slice(arrowIdx + 4);
    return [oldPath, newPath].filter(Boolean);
  }
  return [filePath];
}

export function extractChangesFromPaths(paths) {
  const active = new Set();
  const archived = new Set();
  for (const raw of paths) {
    const norm = String(raw || "").replace(/\\/g, "/");
    const activeMatch = /^openspec\/changes\/([^/]+)\//.exec(norm);
    if (activeMatch && activeMatch[1] !== "archive") {
      active.add(activeMatch[1]);
      continue;
    }
    const archiveMatch = /^openspec\/changes\/archive\/([^/]+)\//.exec(norm);
    if (archiveMatch) {
      archived.add(`archive/${archiveMatch[1]}`);
    }
  }
  const archivedBaseNames = new Set(
    [...archived].map((entry) =>
      entry.slice("archive/".length).replace(/^\d{4}-\d{2}-\d{2}-/, "")
    )
  );
  const remainingActive = [...active].filter((name) => !archivedBaseNames.has(name));
  return [...remainingActive, ...archived].sort();
}

export function parseNumstat(output) {
  const text = String(output || "");
  let files = 0;
  let addedLines = 0;
  let deletedLines = 0;
  const paths = [];

  if (text.includes("\0")) {
    const tokens = text.split("\0");
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (!token) continue;
      const parts = token.split("\t");
      if (parts.length < 3) continue;
      const [addRaw, delRaw, ...rest] = parts;
      const tail = rest.join("\t");
      files += 1;
      if (/^\d+$/.test(addRaw)) addedLines += Number(addRaw);
      if (/^\d+$/.test(delRaw)) deletedLines += Number(delRaw);
      if (parts.length === 3 && tail === "") {
        const oldPath = tokens[i + 1] || "";
        const newPath = tokens[i + 2] || "";
        i += 2;
        if (oldPath) paths.push(oldPath);
        if (newPath) paths.push(newPath);
      } else {
        paths.push(tail);
      }
    }
    return { files, addedLines, deletedLines, totalLines: addedLines + deletedLines, paths };
  }

  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const [addRaw, delRaw, ...rest] = parts;
    const filePath = rest.join("\t");
    files += 1;
    paths.push(...expandGitRenamePath(filePath));
    if (/^\d+$/.test(addRaw)) addedLines += Number(addRaw);
    if (/^\d+$/.test(delRaw)) deletedLines += Number(delRaw);
  }
  return { files, addedLines, deletedLines, totalLines: addedLines + deletedLines, paths };
}

export function matchesBranchPattern(branchName, patterns = ["epic/*", "release/*"]) {
  const name = String(branchName || "").trim();
  if (!name) return false;
  for (const raw of patterns || []) {
    const pat = String(raw || "").trim();
    if (!pat) continue;
    const escaped = pat.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    if (new RegExp(`^${escaped}$`).test(name)) {
      return true;
    }
  }
  return false;
}

export function extractBatchMetadataFromPrBody(body) {
  const cleaned = String(body || "").replace(/<!--[\s\S]*?-->/g, "");
  const modeMatch = /^(?:[-*]\s+)?Mode\s*[:：]\s*(HITL|HOTL|HOOTL)\s*$/im.exec(cleaned);
  const unitMatch = /^(?:[-*]\s+)?Review-Unit\s*[:：]\s*(.+?)\s*$/im.exec(cleaned);
  const mode = modeMatch ? modeMatch[1].toUpperCase() : "";
  const reviewUnit = unitMatch ? unitMatch[1].trim() : "";
  return {
    mode,
    reviewUnit,
    hasBatchMarker: (mode === "HOTL" || mode === "HOOTL") && reviewUnit !== "",
  };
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
  headBranch = "",
  batchBranchPatterns = ["epic/*", "release/*"],
  batchLabel = false,
  batchMetadata = null,
} = {}) {
  const resolvedMaxFiles = validateThreshold(maxFiles, "maxFiles");
  const resolvedMaxLines = validateThreshold(maxLines, "maxLines");
  const totalLines = addedLines + deletedLines;
  const errors = [];
  const warnings = [];
  const info = [];
  let exemptionType = null;

  const isAllowlistedBatchBranch = matchesBranchPattern(headBranch, batchBranchPatterns);
  const hasExplicitBatchMarker = Boolean(batchLabel) || Boolean(batchMetadata?.hasBatchMarker);
  const isPostMergeArchiveFollowup =
    String(headBranch || "").startsWith("chore/close-issue-") &&
    changes.length > 0 &&
    changes.every((c) => c.startsWith("archive/"));

  if (changes.length > 1) {
    if (isPostMergeArchiveFollowup) {
      exemptionType = "post-merge-archive";
      info.push(
        `[Post-Merge Archive Scope] Allowing ${changes.length} archived changes on '${headBranch}': ${changes.join(", ")}`
      );
    } else if (isAllowlistedBatchBranch && hasExplicitBatchMarker) {
      exemptionType = "batch-branch";
      const label = batchMetadata?.hasBatchMarker
        ? `Mode: ${batchMetadata.mode}, Review-Unit: ${batchMetadata.reviewUnit}`
        : "batch label";
      info.push(
        `[Batch Branch Scope] Allowing ${changes.length} OpenSpec changes on '${headBranch}' (${label}): ${changes.join(", ")}`
      );
    } else {
      const hasException = Boolean(allowMultiple) && String(exceptionReason || "").trim() !== "";
      if (!hasException) {
        errors.push(
          `[Multiple Changes] PR modifies ${changes.length} OpenSpec changes (${changes.join(", ")}); expected 1 change per PR (use review:exception label with a documented reason, or allowlisted batch branch with batch label / Mode+Review-Unit metadata)`
        );
      } else {
        exemptionType = "review-exception";
        warnings.push(
          `[Multiple Changes Exception] Allowing ${changes.length} OpenSpec changes (${changes.join(", ")}): ${String(exceptionReason).trim()}`
        );
      }
    }
  } else if (isAllowlistedBatchBranch && hasExplicitBatchMarker) {
    exemptionType = "batch-branch";
    info.push(
      `[Batch Branch Scope] Batch branch '${headBranch}' includes ${changes.length} change(s)${changes.length > 0 ? `: ${changes.join(", ")}` : ""}`
    );
  }

  if (files > resolvedMaxFiles || totalLines > resolvedMaxLines) {
    if (exemptionType === "batch-branch") {
      info.push(
        `[Batch PR Size Summary] ${files} changed file(s), ${totalLines} total changed line(s) (thresholds: ${resolvedMaxFiles} files / ${resolvedMaxLines} lines)`
      );
    } else {
      if (files > resolvedMaxFiles) {
        warnings.push(
          `[PR Size Warning] Changed file count ${files} exceeds threshold ${resolvedMaxFiles}`
        );
      }
      if (totalLines > resolvedMaxLines) {
        warnings.push(
          `[PR Size Warning] Changed line count ${totalLines} exceeds threshold ${resolvedMaxLines}`
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    files,
    addedLines,
    deletedLines,
    totalLines,
    maxFiles: resolvedMaxFiles,
    maxLines: resolvedMaxLines,
    changes,
    headBranch: String(headBranch || ""),
    exemptionType,
    info,
    errors,
    warnings,
  };
}

const EXCEPTION_PLACEHOLDER_RE = /^(?:none|n\/a|na|-+|tbd|なし|該当なし|特になし)$/i;

function isPlaceholderReason(text) {
  const trimmed = String(text || "").trim();
  return trimmed === "" || EXCEPTION_PLACEHOLDER_RE.test(trimmed);
}

export function extractExceptionReasonFromPrBody(body) {
  const cleaned = String(body || "").replace(/<!--[\s\S]*?-->/g, "");
  const lines = cleaned.split(/\r?\n/);
  const headingRe = /^#{2,3}\s+(?:Exception\s+Reason|Multiple\s+Changes\s+Exception|例外理由)\s*$/i;
  const start = lines.findIndex((line) => headingRe.test(line.trim()));

  if (start !== -1) {
    const collected = [];
    for (let i = start + 1; i < lines.length; i++) {
      const line = lines[i];
      if (/^#{1,6}\s+/.test(line.trim())) break;
      const stripped = line.trim().replace(/^[-*]\s+/, "").trim();
      if (!stripped || isPlaceholderReason(stripped)) continue;
      collected.push(stripped);
    }
    const sectionReason = collected.join(" ").trim();
    if (!isPlaceholderReason(sectionReason)) {
      return sectionReason;
    }
  }

  const inlineMatch = /^(?:[-*]\s+)?(?:Exception-Reason|review:exception\s+reason|例外理由)\s*[:：]\s*(.+)$/im.exec(
    cleaned
  );
  if (inlineMatch && !isPlaceholderReason(inlineMatch[1])) {
    return inlineMatch[1].trim();
  }

  return "";
}

function detectCurrentGitBranch(root) {
  try {
    const branch = execFileSync("git", ["-C", root, "rev-parse", "--abbrev-ref", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    return branch === "HEAD" ? "" : branch;
  } catch {
    return "";
  }
}

export function analyzePrScope({
  targetDir = ".",
  base = "origin/master",
  maxFiles = DEFAULT_MAX_FILES,
  maxLines = DEFAULT_MAX_LINES,
  allowMultiple = false,
  exceptionReason = "",
  headBranch,
  batchBranchPatterns = ["epic/*", "release/*"],
  batchLabel = false,
  batchMetadata = null,
} = {}) {
  const resolvedMaxFiles = validateThreshold(maxFiles, "maxFiles");
  const resolvedMaxLines = validateThreshold(maxLines, "maxLines");
  const root = path.resolve(targetDir);
  const resolvedHead = headBranch !== undefined ? headBranch : detectCurrentGitBranch(root);
  const output = execFileSync("git", ["-C", root, "diff", "--numstat", "-z", `${base}...HEAD`], {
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
    maxFiles: resolvedMaxFiles,
    maxLines: resolvedMaxLines,
    allowMultiple,
    exceptionReason,
    headBranch: resolvedHead,
    batchBranchPatterns,
    batchLabel,
    batchMetadata,
  });
}
