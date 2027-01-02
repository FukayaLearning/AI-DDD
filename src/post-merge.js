import fs from "node:fs";
import path from "node:path";
import {
  ISSUE_LOCALE_SIBLING_RE,
  findProposalIssueLine,
  loadIssueFiles,
  writeRoadmap,
} from "./roadmap.js";
import { stampTranslationFile } from "./i18n.js";
import { DEFAULT_FOLLOWUP_MERGE_POLICY, loadProjectConfig } from "./config.js";

const ACTIVE_CHANGE_PATH_RE = /^openspec\/changes\/([^/]+)\//;
const ISSUE_ID_GLOBAL_RE = /\b((?:ISS|ISS2)-\d{4,}-(?:CHORE|FEATURE|HOTFIX))\b/g;
const CLOSING_KEYWORD_RE = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)\b/gi;
const SOURCE_ISSUE_NUM_RE = /\/issues\/(\d+)\/?$/;

export function detectReviewMode({ prTitle = "", prBody = "" } = {}) {
  const combined = `${prTitle}\n${prBody}`.replace(/<!--[\s\S]*?-->/g, "");
  const modeMatch = /^(?:[-*]\s+)?Mode\s*[:：]\s*(HITL|HOTL|HOOTL)\s*$/im.exec(combined);
  const unitMatch = /^(?:[-*]\s+)?Review-Unit\s*[:：]\s*(.+?)\s*$/im.exec(combined);
  return {
    mode: modeMatch ? modeMatch[1].toUpperCase() : "HITL",
    reviewUnit: unitMatch ? unitMatch[1].trim() : "",
  };
}

function normalizeRel(filePath) {
  return String(filePath).trim().replace(/\\/g, "/").replace(/^\.\//, "");
}

function todayUtcIso() {
  return new Date().toISOString().slice(0, 10);
}

function updateFrontMatterStatus(content, nextStatus) {
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const lines = content.split(/\r?\n/);
  if (lines[0] !== "---") {
    throw new Error("Missing opening YAML front-matter delimiter '---'");
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === "---") {
      end = i;
      break;
    }
  }
  if (end === -1) {
    throw new Error("Unterminated YAML front-matter: missing closing '---'");
  }
  let updated = false;
  for (let i = 1; i < end; i++) {
    if (/^status\s*:/.test(lines[i])) {
      lines[i] = `status: ${nextStatus}`;
      updated = true;
      break;
    }
  }
  if (!updated) {
    throw new Error("Front-matter does not contain a 'status:' field");
  }
  return lines.join(eol);
}

function extractGitHubIssueNumber(issue) {
  const match = SOURCE_ISSUE_NUM_RE.exec(issue.source || "");
  if (match) return Number(match[1]);
  if (issue.number !== null && issue.number !== undefined) {
    const n = Number(issue.number);
    if (Number.isInteger(n) && n > 0) return n;
  }
  return null;
}

function findLocaleSiblings(issuesDir, issueId) {
  if (!fs.existsSync(issuesDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(issuesDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!ISSUE_LOCALE_SIBLING_RE.test(entry.name)) continue;
    if (entry.name.startsWith(`${issueId}.`)) {
      results.push(entry.name);
    }
  }
  return results.sort();
}

export function identifyPostMergeTargets(
  root,
  { changedFiles = [], prTitle = "", prBody = "", issues = [] } = {}
) {
  const issueById = new Map(issues.map((issue) => [issue.id, issue]));
  const issueByNum = new Map();
  for (const issue of issues) {
    const num = extractGitHubIssueNumber(issue);
    if (num !== null && !issueByNum.has(num)) {
      issueByNum.set(num, issue);
    }
  }

  const changesDir = path.join(root, "openspec", "changes");
  const touchedChanges = new Set();
  for (const raw of changedFiles) {
    const rel = normalizeRel(raw);
    const match = ACTIVE_CHANGE_PATH_RE.exec(rel);
    if (match && match[1] !== "archive") {
      touchedChanges.add(match[1]);
    }
  }

  const matchedChanges = new Set();
  const matchedIssueIds = new Set();
  const warnings = [];
  let source = "none";

  for (const change of [...touchedChanges].sort()) {
    const changePath = path.join(changesDir, change);
    if (!fs.existsSync(changePath) || !fs.statSync(changePath).isDirectory()) {
      continue;
    }
    matchedChanges.add(change);
    const proposalPath = path.join(changePath, "proposal.md");
    if (fs.existsSync(proposalPath)) {
      const proposalContent = fs.readFileSync(proposalPath, "utf8");
      const issueId = findProposalIssueLine(proposalContent);
      if (issueId) {
        if (issueById.has(issueId)) {
          matchedIssueIds.add(issueId);
          source = "proposal";
        } else {
          warnings.push(
            `[Unknown Issue] openspec/changes/${change}/proposal.md references '${issueId}' which is missing in docs/issues/`
          );
        }
      }
    }
  }

  if (matchedIssueIds.size === 0) {
    const text = `${prTitle}\n${prBody}`;
    let fallbackFound = false;

    for (const match of text.matchAll(ISSUE_ID_GLOBAL_RE)) {
      const id = match[1];
      if (issueById.has(id)) {
        matchedIssueIds.add(id);
        fallbackFound = true;
      } else {
        warnings.push(`[Unknown Issue] PR metadata references '${id}' which is missing in docs/issues/`);
      }
    }

    for (const match of text.matchAll(CLOSING_KEYWORD_RE)) {
      const num = Number(match[1]);
      const issue = issueByNum.get(num);
      if (issue) {
        matchedIssueIds.add(issue.id);
        fallbackFound = true;
      }
    }

    if (fallbackFound) {
      source = "pr-metadata";
      for (const id of [...matchedIssueIds].sort()) {
        const issue = issueById.get(id);
        if (issue && issue.change) {
          const changePath = path.join(changesDir, issue.change);
          if (fs.existsSync(changePath) && fs.statSync(changePath).isDirectory()) {
            matchedChanges.add(issue.change);
          }
        }
      }
    }
  }

  return {
    source,
    changes: [...matchedChanges].sort(),
    issueIds: [...matchedIssueIds].sort(),
    warnings,
  };
}

export function closeMergedPr(
  targetDir,
  {
    changedFiles = [],
    prTitle = "",
    prBody = "",
    date = todayUtcIso(),
    dryRun = false,
  } = {}
) {
  const root = path.resolve(targetDir);
  const loadedCfg = loadProjectConfig(root);
  const modeMeta = detectReviewMode({ prTitle, prBody });
  const policyMap = loadedCfg.config?.git?.postMergeFollowupMerge ?? DEFAULT_FOLLOWUP_MERGE_POLICY;
  const reviewMode = modeMeta.mode;
  const reviewUnit = modeMeta.reviewUnit;
  const followupMergePolicy = policyMap[reviewMode] || (reviewMode === "HOOTL" ? "auto" : "human");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return {
      ok: false,
      skipped: false,
      root,
      date,
      dryRun,
      source: "none",
      reviewMode,
      reviewUnit,
      followupMergePolicy,
      matchedChanges: [],
      matchedIssues: [],
      archivedChanges: [],
      updatedIssues: [],
      stampedTranslations: [],
      githubIssueNumbers: [],
      warnings: [],
      errors: [`[Invalid Date] '${date}' must be YYYY-MM-DD`],
    };
  }

  const loaded = loadIssueFiles(root);
  const errors = [...loaded.errors];
  const targets = identifyPostMergeTargets(root, {
    changedFiles,
    prTitle,
    prBody,
    issues: loaded.issues,
  });

  if (targets.changes.length === 0 && targets.issueIds.length === 0) {
    return {
      ok: errors.length === 0,
      skipped: true,
      root,
      date,
      dryRun,
      source: targets.source,
      reviewMode,
      reviewUnit,
      followupMergePolicy,
      matchedChanges: [],
      matchedIssues: [],
      archivedChanges: [],
      updatedIssues: [],
      stampedTranslations: [],
      githubIssueNumbers: [],
      warnings: targets.warnings,
      errors,
    };
  }

  const changesDir = path.join(root, "openspec", "changes");
  const archiveDir = path.join(changesDir, "archive");
  const issueById = new Map(loaded.issues.map((issue) => [issue.id, issue]));

  const plannedArchives = [];
  for (const change of targets.changes) {
    const src = path.join(changesDir, change);
    const dst = path.join(archiveDir, `${date}-${change}`);
    if (fs.existsSync(dst)) {
      errors.push(
        `[Archive Destination Exists] openspec/changes/archive/${date}-${change} already exists`
      );
      continue;
    }
    plannedArchives.push({ change, src, dst });
  }

  if (errors.length > 0) {
    return {
      ok: false,
      skipped: false,
      root,
      date,
      dryRun,
      source: targets.source,
      reviewMode,
      reviewUnit,
      followupMergePolicy,
      matchedChanges: targets.changes,
      matchedIssues: targets.issueIds,
      archivedChanges: [],
      updatedIssues: [],
      stampedTranslations: [],
      githubIssueNumbers: [],
      warnings: targets.warnings,
      errors,
    };
  }

  const archivedChanges = [];
  for (const { change, src, dst } of plannedArchives) {
    if (!dryRun) {
      fs.mkdirSync(archiveDir, { recursive: true });
      fs.renameSync(src, dst);
    }
    archivedChanges.push({
      change,
      from: `openspec/changes/${change}`,
      to: `openspec/changes/archive/${date}-${change}`,
    });
  }

  const updatedIssues = [];
  const stampedTranslations = [];
  const ghNumbers = new Set();

  for (const id of targets.issueIds) {
    const issue = issueById.get(id);
    if (!issue) continue;

    const num = extractGitHubIssueNumber(issue);
    if (num !== null) ghNumbers.add(num);

    if (issue.status === "done" || issue.status === "rejected") {
      continue;
    }

    const relPath = path.relative(root, issue.path).replace(/\\/g, "/");
    if (!dryRun) {
      const raw = fs.readFileSync(issue.path, "utf8");
      const next = updateFrontMatterStatus(raw, "done");
      fs.writeFileSync(issue.path, next, "utf8");
    }
    updatedIssues.push({
      id: issue.id,
      file: relPath,
      from: issue.status,
      to: "done",
    });

    const siblings = findLocaleSiblings(loaded.dir, issue.id);
    for (const sibling of siblings) {
      const relSibling = path.join("docs", "issues", sibling).replace(/\\/g, "/");
      if (!dryRun) {
        stampTranslationFile(root, relSibling);
      }
      stampedTranslations.push(relSibling);
    }
  }

  if (!dryRun && loaded.exists && (updatedIssues.length > 0 || archivedChanges.length > 0)) {
    const refreshed = loadIssueFiles(root);
    writeRoadmap(root, refreshed.issues);
  }

  return {
    ok: errors.length === 0,
    skipped: false,
    root,
    date,
    dryRun,
    source: targets.source,
    reviewMode,
    reviewUnit,
    followupMergePolicy,
    matchedChanges: targets.changes,
    matchedIssues: targets.issueIds,
    archivedChanges,
    updatedIssues,
    stampedTranslations,
    githubIssueNumbers: [...ghNumbers].sort((a, b) => a - b),
    warnings: targets.warnings,
    errors,
  };
}
