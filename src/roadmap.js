import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export const ISSUE_ID_RE = /^(ISS|ISS2)-(\d{4,})-(CHORE|FEATURE|HOTFIX)$/;
export const ISSUE_FILE_RE = /^(ISS|ISS2)-(\d{4,})-(CHORE|FEATURE|HOTFIX)\.md$/;
export const ISSUE_LOCALE_SIBLING_RE =
  /^(ISS|ISS2)-(\d{4,})-(CHORE|FEATURE|HOTFIX)\.([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*)\.md$/;

export const STATUSES = ["ready", "proposed", "review", "done", "hold", "rejected"];
export const CATEGORIES = ["BUG", "QUAL", "DOC", "LOC", "ARCH", "TOOL"];
export const ORIGINS = ["human", "ai-sub-issue"];
export const REQUIRED_FIELDS = ["id", "status", "category", "agreed", "change", "source"];

function stripInlineComment(raw) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === "#" && !inSingle && !inDouble) {
      if (i === 0 || /\s/.test(raw[i - 1])) {
        return raw.slice(0, i).trimEnd();
      }
    }
  }
  return raw;
}

export function parseFrontMatter(content) {
  const lines = content.split(/\r?\n/);
  if (lines[0] !== "---") {
    return { data: {}, body: content };
  }

  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === "---") {
      end = i;
      break;
    }
  }
  if (end === -1) {
    throw new Error("Unterminated front-matter: missing closing '---'");
  }

  const data = {};
  for (let i = 1; i < end; i++) {
    const raw = lines[i];
    if (raw.trim() === "" || raw.trim().startsWith("#")) continue;
    const colon = raw.indexOf(":");
    if (colon === -1) {
      throw new Error(`Invalid front-matter line: '${raw}' (expected 'key: value')`);
    }
    const key = raw.slice(0, colon).trim();
    if (key === "") {
      throw new Error(`Invalid front-matter line: '${raw}' (empty key)`);
    }
    let value = stripInlineComment(raw.slice(colon + 1)).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }

  return { data, body: lines.slice(end + 1).join("\n") };
}

export function parseIssueId(id) {
  const match = ISSUE_ID_RE.exec(id);
  if (!match) return null;
  const namespace = match[1];
  const number = match[2];
  const type = match[3];
  if (namespace === "ISS" && number.length !== 4) return null;
  return { namespace, number, type };
}

export function validateIssueFileName(fileName, id) {
  const errors = [];
  if (fileName !== `${id}.md`) {
    errors.push(`[File Name Mismatch] ${fileName}: file name must be '${id}.md'`);
  }
  return errors;
}

export function readIssueFile(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  const fileName = path.basename(filePath);
  const { data, body } = parseFrontMatter(content);
  const errors = [];

  const id = data.id || "";
  const parsedId = parseIssueId(id);
  if (!parsedId) {
    errors.push(
      `[Invalid Issue ID] ${fileName}: '${id}' must match ISS-<NNNN>-<TYPE> or ISS2-<NNNN>-<TYPE>`
    );
  }
  errors.push(...validateIssueFileName(fileName, id));

  for (const field of REQUIRED_FIELDS) {
    if (!(field in data)) {
      errors.push(`[Missing Field] ${fileName}: front-matter must contain '${field}'`);
    }
  }

  return {
    path: filePath,
    fileName,
    id,
    namespace: parsedId ? parsedId.namespace : null,
    number: parsedId ? parsedId.number : null,
    type: parsedId ? parsedId.type : null,
    status: data.status || "",
    category: data.category || "",
    agreed: data.agreed || "",
    origin: data.origin || "human",
    parent: data.parent || "",
    delegatedAt: data.delegated_at || "",
    change: data.change || "",
    source: data.source || "",
    title: data.title || "",
    titleJa: data.title_ja || "",
    body,
    errors,
  };
}

export function loadIssueFiles(targetDir) {
  const issuesDir = path.join(path.resolve(targetDir), "docs", "issues");
  if (!fs.existsSync(issuesDir)) {
    return { exists: false, dir: issuesDir, issues: [], errors: [] };
  }

  const issues = [];
  const errors = [];
  for (const entry of fs.readdirSync(issuesDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    if (ISSUE_LOCALE_SIBLING_RE.test(entry.name)) continue;
    try {
      const issue = readIssueFile(path.join(issuesDir, entry.name));
      issues.push(issue);
      errors.push(...issue.errors);
    } catch (e) {
      errors.push(`[Unreadable Issue File] ${entry.name}: ${e.message}`);
    }
  }

  issues.sort((a, b) => {
    const na = a.number === null ? -1 : Number(a.number);
    const nb = b.number === null ? -1 : Number(b.number);
    if (na !== nb) return na - nb;
    return a.id.localeCompare(b.id);
  });

  return { exists: true, dir: issuesDir, issues, errors };
}

function escapeCell(value) {
  return String(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function renderRoadmap(issues, { locale = "en" } = {}) {
  const isJa = locale === "ja";
  const lines = [
    "<!-- generated by ai-ddd roadmap; do not edit -->",
    "",
    isJa ? "# ロードマップ" : "# Roadmap",
    "",
    "| ID | Category | Title | Agreed | Change | Status |",
    "| :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  const active = issues.filter((issue) => issue.status !== "done" && issue.status !== "rejected");
  for (const issue of active) {
    const title = isJa ? issue.titleJa || issue.title : issue.title;
    const agreedCol =
      issue.origin === "ai-sub-issue"
        ? `delegated:${issue.delegatedAt || "-"}`
        : issue.agreed;
    lines.push(
      `| ${escapeCell(issue.id)} | ${escapeCell(issue.category)} | ${escapeCell(title)} | ${escapeCell(agreedCol)} | ${escapeCell(issue.change || "-")} | ${escapeCell(issue.status)} |`
    );
  }
  lines.push("");
  return lines.join("\n");
}

export function writeRoadmap(targetDir, issues) {
  const docsDir = path.join(path.resolve(targetDir), "docs");
  fs.mkdirSync(docsDir, { recursive: true });
  const enPath = path.join(docsDir, "roadmap.md");
  const jaPath = path.join(docsDir, "roadmap.ja.md");
  fs.writeFileSync(enPath, renderRoadmap(issues, { locale: "en" }), "utf8");
  fs.writeFileSync(jaPath, renderRoadmap(issues, { locale: "ja" }), "utf8");
  return { enPath, jaPath };
}

const PROPOSAL_ISSUE_RE =
  /^Issue:\s*((?:ISS|ISS2)-\d{4,}-(?:CHORE|FEATURE|HOTFIX))\s*$/;

function findActiveProposals(root) {
  const changesDir = path.join(root, "openspec", "changes");
  const results = [];
  if (!fs.existsSync(changesDir)) return results;
  for (const entry of fs.readdirSync(changesDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "archive") continue;
    const proposalPath = path.join(changesDir, entry.name, "proposal.md");
    if (!fs.existsSync(proposalPath)) continue;
    results.push({
      rel: path.relative(root, proposalPath).replace(/\\/g, "/"),
      content: fs.readFileSync(proposalPath, "utf8"),
    });
  }
  return results;
}

export function findProposalIssueLine(content) {
  const lines = content.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => line.trim() === "# Proposal");
  if (headingIndex === -1) return null;
  for (let i = headingIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === "") continue;
    const match = PROPOSAL_ISSUE_RE.exec(line);
    return match ? match[1] : null;
  }
  return null;
}

export function findUndecidedParameters(body) {
  const lines = String(body || "").split(/\r?\n/);
  const headingRe = /^##\s+(?:Parameters|パラメーター)\s*$/i;
  const start = lines.findIndex((line) => headingRe.test(line.trim()));
  if (start === -1) return [];
  const undecided = [];
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^##\s+/.test(line)) break;
    // Match only top-level unchecked items; indented unchosen options preserve discussion history.
    const match = /^[-*]\s+\[ \]\s+(.*)$/.exec(line);
    if (match) {
      undecided.push(match[1].trim());
    }
  }
  return undecided;
}

export function classifyChangeLocation(root, change) {
  const changesDir = path.join(root, "openspec", "changes");
  const active = fs.existsSync(path.join(changesDir, change));
  let archived = false;
  const archiveDir = path.join(changesDir, "archive");
  if (fs.existsSync(archiveDir)) {
    for (const entry of fs.readdirSync(archiveDir)) {
      if (entry === change || entry.endsWith(`-${change}`)) {
        archived = true;
        break;
      }
    }
  }
  return { active, archived };
}

function checkBaseSync(root, base) {
  const errors = [];

  try {
    execFileSync("git", ["-C", root, "rev-parse", "--is-inside-work-tree"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    return { ref: base, skipped: true, behind: false, errors };
  }

  try {
    execFileSync("git", ["-C", root, "rev-parse", "--verify", "--quiet", base], {
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    errors.push(`[Base Ref Not Found] ${base}: fetch the base branch before running --base`);
    return { ref: base, skipped: false, behind: false, errors };
  }

  try {
    execFileSync("git", ["-C", root, "merge-base", "--is-ancestor", base, "HEAD"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { ref: base, skipped: false, behind: false, errors };
  } catch {
    errors.push(
      `[Base Branch Behind] ${base}: merge or rebase the base branch into the current branch`
    );
    return { ref: base, skipped: false, behind: true, errors };
  }
}

export function checkRoadmap(targetDir, { base } = {}) {
  const root = path.resolve(targetDir);
  const baseResult = base ? checkBaseSync(root, base) : null;
  const baseErrors = baseResult ? baseResult.errors : [];
  const loaded = loadIssueFiles(root);
  if (!loaded.exists) {
    return {
      ok: baseErrors.length === 0,
      skipped: true,
      root,
      base: baseResult,
      issues: [],
      errors: baseErrors,
      summary: { issues: 0, proposals: 0 },
    };
  }

  const errors = [...baseErrors, ...loaded.errors];
  const seen = new Map();

  for (const issue of loaded.issues) {
    if (issue.id) {
      if (seen.has(issue.id)) {
        errors.push(
          `[Duplicate Issue ID] ${issue.fileName}: '${issue.id}' already defined in ${seen.get(issue.id)}`
        );
      } else {
        seen.set(issue.id, issue.fileName);
      }
      if (/^(REQ|SCN|UT|IT)-/.test(issue.id)) {
        errors.push(
          `[ID Collision] ${issue.fileName}: '${issue.id}' collides with a requirement/test ID prefix`
        );
      }
    }

    if (!STATUSES.includes(issue.status)) {
      errors.push(
        `[Invalid Status] ${issue.fileName}: '${issue.status}' must be one of ${STATUSES.join(", ")}`
      );
    }
    if (!CATEGORIES.includes(issue.category)) {
      errors.push(
        `[Invalid Category] ${issue.fileName}: '${issue.category}' must be one of ${CATEGORIES.join(", ")}`
      );
    }
    const origin = issue.origin || "human";
    if (!ORIGINS.includes(origin)) {
      errors.push(
        `[Invalid Origin] ${issue.fileName}: '${origin}' must be one of ${ORIGINS.join(", ")}`
      );
    } else if (origin === "ai-sub-issue") {
      if (issue.agreed) {
        errors.push(
          `[Misrepresented Human Agreement] ${issue.fileName}: 'ai-sub-issue' must leave 'agreed' empty and use 'delegated_at'`
        );
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(issue.delegatedAt)) {
        errors.push(
          `[Invalid Delegated Date] ${issue.fileName}: '${issue.delegatedAt}' must be YYYY-MM-DD`
        );
      }
      if (!issue.parent) {
        errors.push(
          `[Invalid Parent Issue] ${issue.fileName}: 'ai-sub-issue' requires a 'parent' issue ID`
        );
      } else {
        const byId = new Map(loaded.issues.map((item) => [item.id, item]));
        const visited = new Set([issue.id]);
        let curId = issue.parent;
        let foundHumanAncestor = false;
        while (curId) {
          if (visited.has(curId)) {
            errors.push(
              `[Parent Cycle] ${issue.fileName}: circular parent reference involving '${curId}'`
            );
            foundHumanAncestor = true; // Avoid duplicate invalid-parent error for cycle
            break;
          }
          visited.add(curId);
          const parentIssue = byId.get(curId);
          if (!parentIssue) {
            errors.push(
              `[Invalid Parent Issue] ${issue.fileName}: parent '${curId}' not found in docs/issues/`
            );
            foundHumanAncestor = true;
            break;
          }
          if ((parentIssue.origin || "human") === "human") {
            if (/^\d{4}-\d{2}-\d{2}$/.test(parentIssue.agreed)) {
              foundHumanAncestor = true;
            }
            break;
          }
          curId = parentIssue.parent;
        }
        if (!foundHumanAncestor) {
          errors.push(
            `[Invalid Parent Issue] ${issue.fileName}: parent chain from '${issue.parent}' does not trace to a human-agreed ancestor`
          );
        }
      }
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(issue.agreed)) {
      errors.push(`[Invalid Agreed Date] ${issue.fileName}: '${issue.agreed}' must be YYYY-MM-DD`);
    }
    if (issue.status === "ready") {
      const undecided = findUndecidedParameters(issue.body);
      if (undecided.length > 0) {
        errors.push(
          `[Undecided Parameters] ${issue.fileName}: status 'ready' has ${undecided.length} undecided parameter(s) (${undecided.join("; ")}); expected all top-level parameters checked or status 'hold'`
        );
      }
    }
    if (issue.status === "proposed" || issue.status === "review") {
      if (!issue.change) {
        errors.push(
          `[Missing Change] ${issue.fileName}: status '${issue.status}' requires a change`
        );
      } else {
        const loc = classifyChangeLocation(root, issue.change);
        if (!loc.active && loc.archived) {
          errors.push(
            `[Archived Change] ${issue.fileName}: status '${issue.status}' expects active change '${issue.change}', but it is archived`
          );
        } else if (!loc.active) {
          errors.push(
            `[Missing Change Directory] ${issue.fileName}: change '${issue.change}' not found`
          );
        }
      }
    }
    if (issue.status === "done" && issue.change) {
      const loc = classifyChangeLocation(root, issue.change);
      if (loc.active && !loc.archived) {
        errors.push(
          `[Unarchived Change] ${issue.fileName}: status 'done' expects archived change '${issue.change}', but it is still active`
        );
      } else if (!loc.archived) {
        errors.push(
          `[Missing Change Directory] ${issue.fileName}: change '${issue.change}' not found`
        );
      }
    }
  }

  const proposals = findActiveProposals(root);
  for (const proposal of proposals) {
    const issueId = findProposalIssueLine(proposal.content);
    if (!issueId) {
      errors.push(
        `[Missing Issue Line] ${proposal.rel}: '# Proposal' must be followed by 'Issue: ISS-<NNNN>-<TYPE>'`
      );
    } else if (!seen.has(issueId)) {
      errors.push(
        `[Orphan Issue Reference] ${proposal.rel}: '${issueId}' is not defined in docs/issues/`
      );
    }
  }

  for (const locale of ["en", "ja"]) {
    const rel = locale === "ja" ? "docs/roadmap.ja.md" : "docs/roadmap.md";
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) {
      errors.push(`[Missing Roadmap] ${rel}: run 'ai-ddd roadmap --write'`);
      continue;
    }
    const expected = renderRoadmap(loaded.issues, { locale });
    if (fs.readFileSync(abs, "utf8") !== expected) {
      errors.push(`[Stale Roadmap] ${rel}: regenerate with 'ai-ddd roadmap --write'`);
    }
  }

  return {
    ok: errors.length === 0,
    skipped: false,
    root,
    base: baseResult,
    issues: loaded.issues,
    errors,
    summary: { issues: loaded.issues.length, proposals: proposals.length },
  };
}

function normalizeTitle(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function jaccardSimilarity(a, b) {
  const tokA = new Set(normalizeTitle(a).split(" ").filter(Boolean));
  const tokB = new Set(normalizeTitle(b).split(" ").filter(Boolean));
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let intersection = 0;
  for (const t of tokA) {
    if (tokB.has(t)) intersection++;
  }
  const union = tokA.size + tokB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function hasHumanAgreedAncestor(byId, startId) {
  const visited = new Set();
  let curId = startId;
  while (curId) {
    if (visited.has(curId)) return false;
    visited.add(curId);
    const item = byId.get(curId);
    if (!item) return false;
    if ((item.origin || "human") === "human") {
      return /^\d{4}-\d{2}-\d{2}$/.test(item.agreed);
    }
    curId = item.parent;
  }
  return false;
}

export function checkSubIssueCreation({
  targetDir = ".",
  parentId,
  title,
  runId = null,
  maxPerParent = 10,
  maxPerLoop = 20,
} = {}) {
  const root = path.resolve(targetDir);
  const loaded = loadIssueFiles(root);
  const byId = new Map(loaded.issues.map((item) => [item.id, item]));
  const cleanParent = String(parentId || "").trim();
  const cleanTitle = String(title || "").trim();

  if (!cleanParent || !byId.has(cleanParent)) {
    return {
      allowed: false,
      reason: `Parent issue '${cleanParent}' not found in docs/issues/`,
      duplicateOf: null,
      parentCount: 0,
      loopCount: 0,
      escalate: true,
    };
  }
  if (!hasHumanAgreedAncestor(byId, cleanParent)) {
    return {
      allowed: false,
      reason: `Parent issue '${cleanParent}' does not trace to a human-agreed ancestor`,
      duplicateOf: null,
      parentCount: 0,
      loopCount: 0,
      escalate: true,
    };
  }
  if (!cleanTitle) {
    return {
      allowed: false,
      reason: "Sub-Issue title must be non-empty",
      duplicateOf: null,
      parentCount: 0,
      loopCount: 0,
      escalate: false,
    };
  }

  const siblings = loaded.issues.filter(
    (item) => (item.origin || "human") === "ai-sub-issue" && item.parent === cleanParent
  );
  const normCandidate = normalizeTitle(cleanTitle);
  for (const sib of siblings) {
    const normSib = normalizeTitle(sib.title);
    if (normCandidate === normSib || jaccardSimilarity(cleanTitle, sib.title) >= 0.75) {
      return {
        allowed: false,
        reason: `Duplicate or near-duplicate sibling Sub-Issue detected: ${sib.id} ('${sib.title}')`,
        duplicateOf: sib.id,
        parentCount: siblings.length,
        loopCount: loaded.issues.filter((i) => i.origin === "ai-sub-issue").length,
        escalate: false,
      };
    }
  }

  const parentCount = siblings.length;
  let loopCount = loaded.issues.filter((i) => i.origin === "ai-sub-issue").length;
  if (runId) {
    const statePath = path.join(root, "docs", "loops", runId, "state.json");
    if (fs.existsSync(statePath)) {
      try {
        const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
        if (typeof state.issueFlow?.created === "number") {
          loopCount = Math.max(loopCount, state.issueFlow.created);
        }
      } catch {
        // Ignore unreadable state and fall back to issue count.
      }
    }
  }

  if (parentCount >= maxPerParent) {
    return {
      allowed: false,
      reason: `Per-parent Sub-Issue cap reached for '${cleanParent}' (${parentCount}/${maxPerParent})`,
      duplicateOf: null,
      parentCount,
      loopCount,
      escalate: true,
    };
  }
  if (loopCount >= maxPerLoop) {
    return {
      allowed: false,
      reason: `Per-loop Sub-Issue cap reached (${loopCount}/${maxPerLoop})`,
      duplicateOf: null,
      parentCount,
      loopCount,
      escalate: true,
    };
  }

  return {
    allowed: true,
    reason: "Sub-Issue creation permitted",
    duplicateOf: null,
    parentCount,
    loopCount,
    escalate: false,
  };
}

export function buildIssueFlowReport({ targetDir = ".", runId = null } = {}) {
  const root = path.resolve(targetDir);
  const loaded = loadIssueFiles(root);
  const emptyCounts = () =>
    Object.fromEntries(STATUSES.map((st) => [st, 0]));
  const byOrigin = {
    human: { total: 0, byStatus: emptyCounts() },
    "ai-sub-issue": { total: 0, byStatus: emptyCounts() },
  };
  const byParent = {};
  const exceptions = [];

  for (const issue of loaded.issues) {
    const orig = issue.origin === "ai-sub-issue" ? "ai-sub-issue" : "human";
    byOrigin[orig].total++;
    if (issue.status in byOrigin[orig].byStatus) {
      byOrigin[orig].byStatus[issue.status]++;
    }
    if (orig === "ai-sub-issue") {
      const parentKey = issue.parent || "(unlinked)";
      if (!byParent[parentKey]) byParent[parentKey] = [];
      byParent[parentKey].push({
        id: issue.id,
        status: issue.status,
        delegatedAt: issue.delegatedAt,
        title: issue.title,
        change: issue.change || null,
        source: issue.source || null,
      });
    }
    if (issue.status === "hold") {
      exceptions.push({ type: "hold", id: issue.id, title: issue.title });
    }
  }

  let loop = null;
  if (runId) {
    const statePath = path.join(root, "docs", "loops", runId, "state.json");
    if (fs.existsSync(statePath)) {
      try {
        const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
        loop = {
          runId: state.runId,
          mode: state.mode,
          status: state.status,
          issueFlow: state.issueFlow,
          blockedChanges: (state.changes || []).filter((c) => c.status === "blocked"),
          openRisks: state.risks || [],
          reportPath: `docs/loops/${runId}/report.md`,
        };
        for (const r of state.risks || []) {
          if (r.severity === "high" || r.severity === "blocking") {
            exceptions.push({ type: "risk", id: r.id, summary: r.summary });
          }
        }
      } catch {
        exceptions.push({ type: "loop-state-error", id: runId, summary: "Unreadable state.json" });
      }
    }
  }

  return {
    ok: true,
    target: root,
    totalIssues: loaded.issues.length,
    byOrigin,
    byParent,
    exceptions,
    loop,
    links: {
      roadmap: "docs/roadmap.md",
      roadmapJa: "docs/roadmap.ja.md",
      ...(loop ? { loopReport: loop.reportPath } : {}),
    },
  };
}
