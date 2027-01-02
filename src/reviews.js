import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { findProposalIssueLine, parseFrontMatter } from "./roadmap.js";

export const VALID_REVIEW_STATUSES = ["open", "in_progress", "closed"];
export const VALID_PERSPECTIVE_STATUSES = ["pending", "in_progress", "completed"];
export const VALID_REVIEW_SCOPES = ["change", "persistent"];

const REVIEW_STATUS_SET = new Set(VALID_REVIEW_STATUSES);
const PERSPECTIVE_STATUS_SET = new Set(VALID_PERSPECTIVE_STATUSES);
const REVIEW_SCOPE_SET = new Set(VALID_REVIEW_SCOPES);
const SAFE_SEGMENT_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const SAFE_CHANGE_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

function assertSafeSegment(value, label) {
  const clean = String(value ?? "").trim();
  if (!clean || !SAFE_SEGMENT_RE.test(clean) || clean.includes("..")) {
    throw new Error(`Invalid ${label} '${value}': expected safe identifier matching ${SAFE_SEGMENT_RE.source}`);
  }
  return clean;
}

function escapeCell(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim() || "-";
}

function escapeYaml(value) {
  const str = String(value ?? "").replace(/\r?\n/g, " ").trim();
  if (str === "") return "";
  if (/[:#"'[\]{},&*?|>!%@`]/.test(str)) {
    return JSON.stringify(str);
  }
  return str;
}

export function getReviewDir(targetDir = ".", change, scope = "persistent") {
  const cleanChange = assertSafeSegment(change, "change");
  if (!REVIEW_SCOPE_SET.has(scope)) {
    throw new Error(
      `Invalid review scope '${scope}': expected one of ${VALID_REVIEW_SCOPES.join(", ")}`
    );
  }
  const root = path.resolve(targetDir);
  if (scope === "change") {
    return path.join(root, "openspec", "changes", cleanChange, "evidence", "reviews");
  }
  return path.join(root, "docs", "reviews", cleanChange);
}

function renderFeedbackMarkdown({ change, scope, consolidatedAt, records }) {
  const openCount = records.filter((r) => r.status !== "closed").length;
  const closedCount = records.length - openCount;
  const lines = [
    "---",
    `change: ${change}`,
    `scope: ${scope}`,
    `consolidated_at: ${consolidatedAt}`,
    `total: ${records.length}`,
    `open: ${openCount}`,
    `closed: ${closedCount}`,
    "---",
    "",
    `# Review Feedback: ${change}`,
    "",
    "| ID | Source | Reviewer | Content | Status | Addressed By | Closed By |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
  ];
  for (const r of records) {
    lines.push(
      `| ${escapeCell(r.id)} | ${escapeCell(r.source)} | ${escapeCell(r.reviewer)} | ${escapeCell(r.content)} | ${escapeCell(r.status)} | ${escapeCell(r.addressedBy)} | ${escapeCell(r.closedBy)} |`
    );
  }
  lines.push("");
  return lines.join("\n");
}

export function recordReviewFinding({
  targetDir = ".",
  change,
  scope = "persistent",
  commentId,
  githubCommentId = "",
  perspective = "general",
  groupKey = "",
  reviewer = "",
  source = "review",
  content = "",
  status = "open",
  now = new Date().toISOString(),
} = {}) {
  const cleanCommentId = assertSafeSegment(commentId, "commentId");
  const cleanPerspective = assertSafeSegment(perspective, "perspective");
  if (!REVIEW_STATUS_SET.has(status)) {
    throw new Error(
      `Invalid review status '${status}': expected one of ${VALID_REVIEW_STATUSES.join(", ")}`
    );
  }
  const reviewDir = getReviewDir(targetDir, change, scope);
  const findingsDir = path.join(reviewDir, "findings");
  fs.mkdirSync(findingsDir, { recursive: true });
  const findingPath = path.join(findingsDir, `${cleanCommentId}.md`);
  const cleanGroupKey = String(groupKey || cleanPerspective).trim();
  const cleanGithubId = String(githubCommentId || "").trim();

  const lines = [
    "---",
    `comment_id: ${cleanCommentId}`,
    `github_comment_id: ${escapeYaml(cleanGithubId)}`,
    `perspective: ${cleanPerspective}`,
    `group_key: ${escapeYaml(cleanGroupKey)}`,
    `reviewer: ${escapeYaml(reviewer)}`,
    `source: ${escapeYaml(source)}`,
    `status: ${status}`,
    `created_at: ${now}`,
    "---",
    "",
    String(content || "").trim(),
    "",
  ];
  fs.writeFileSync(findingPath, lines.join("\n"), "utf8");
  return {
    ok: true,
    findingPath,
    finding: {
      commentId: cleanCommentId,
      githubCommentId: cleanGithubId,
      perspective: cleanPerspective,
      groupKey: cleanGroupKey,
      reviewer: String(reviewer || ""),
      source: String(source || ""),
      status,
      content: String(content || "").trim(),
      createdAt: now,
    },
  };
}

export function setPerspectiveProgress({
  targetDir = ".",
  change,
  scope = "persistent",
  perspective,
  status,
  reviewer = "",
  note = "",
  now = new Date().toISOString(),
} = {}) {
  const cleanPerspective = assertSafeSegment(perspective, "perspective");
  if (!PERSPECTIVE_STATUS_SET.has(status)) {
    throw new Error(
      `Invalid perspective status '${status}': expected one of ${VALID_PERSPECTIVE_STATUSES.join(", ")}`
    );
  }
  const reviewDir = getReviewDir(targetDir, change, scope);
  const perspectivesDir = path.join(reviewDir, "perspectives");
  fs.mkdirSync(perspectivesDir, { recursive: true });
  const progressPath = path.join(perspectivesDir, `${cleanPerspective}.json`);
  const record = {
    perspective: cleanPerspective,
    status,
    reviewer: String(reviewer || ""),
    note: String(note || ""),
    updatedAt: now,
  };
  fs.writeFileSync(progressPath, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  return { ok: true, progressPath, record };
}

function loadFindingsFromDir(reviewDir) {
  const findingsDir = path.join(reviewDir, "findings");
  if (!fs.existsSync(findingsDir)) return [];
  const findings = [];
  for (const entry of fs.readdirSync(findingsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const raw = fs.readFileSync(path.join(findingsDir, entry.name), "utf8");
    const { data, body } = parseFrontMatter(raw);
    findings.push({
      fileName: entry.name,
      commentId: data.comment_id || entry.name.replace(/\.md$/, ""),
      githubCommentId: data.github_comment_id || "",
      perspective: data.perspective || "general",
      groupKey: data.group_key || data.perspective || entry.name.replace(/\.md$/, ""),
      reviewer: data.reviewer || "",
      source: data.source || "review",
      status: data.status || "open",
      createdAt: data.created_at || "",
      content: body.trim(),
    });
  }
  return findings;
}

function loadPerspectivesFromDir(reviewDir) {
  const perspectivesDir = path.join(reviewDir, "perspectives");
  if (!fs.existsSync(perspectivesDir)) return [];
  const list = [];
  for (const entry of fs.readdirSync(perspectivesDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const parsed = JSON.parse(fs.readFileSync(path.join(perspectivesDir, entry.name), "utf8"));
    list.push(parsed);
  }
  return list;
}

export function consolidateReviewFindings({
  targetDir = ".",
  change,
  scope = "persistent",
  force = false,
  now = new Date().toISOString(),
} = {}) {
  const cleanChange = assertSafeSegment(change, "change");
  const reviewDir = getReviewDir(targetDir, cleanChange, scope);
  const perspectives = loadPerspectivesFromDir(reviewDir);
  if (!force) {
    const incomplete = perspectives.filter((p) => p.status !== "completed");
    if (incomplete.length > 0) {
      throw new Error(
        `Cannot consolidate '${cleanChange}' while perspective(s) are incomplete: ${incomplete.map((p) => `${p.perspective}(${p.status})`).join(", ")}`
      );
    }
  }

  const findings = loadFindingsFromDir(reviewDir);
  const grouped = new Map();
  for (const f of findings) {
    const key = f.groupKey || f.perspective || f.commentId;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(f);
  }

  const records = [];
  const deleteGithubCommentIds = [];
  let seq = 1;
  for (const [groupKey, items] of grouped.entries()) {
    const id = `RV-${cleanChange}-${String(seq++).padStart(3, "0")}`;
    const reviewers = [...new Set(items.map((i) => i.reviewer).filter(Boolean))].join(", ");
    const sources = [...new Set(items.map((i) => i.source).filter(Boolean))].join(", ");
    const content = items
      .map((i) => (items.length > 1 ? `[${i.commentId}] ${i.content}` : i.content))
      .join(" / ");
    const commentIds = items.map((i) => i.commentId);
    const ghIds = items.map((i) => i.githubCommentId).filter(Boolean);
    deleteGithubCommentIds.push(...ghIds);
    const status = items.every((i) => i.status === "closed")
      ? "closed"
      : items.some((i) => i.status === "in_progress")
        ? "in_progress"
        : "open";
    records.push({
      id,
      groupKey,
      perspectives: [...new Set(items.map((i) => i.perspective))],
      commentIds,
      githubCommentIds: ghIds,
      source: sources || "review",
      reviewer: reviewers || "-",
      content,
      status,
      addressedBy: "",
      closedBy: "",
      updatedAt: now,
    });
  }

  fs.mkdirSync(reviewDir, { recursive: true });
  const consolidation = {
    change: cleanChange,
    scope,
    consolidatedAt: now,
    records,
    deleteGithubCommentIds: [...new Set(deleteGithubCommentIds)],
  };
  const consolidationPath = path.join(reviewDir, "consolidation.json");
  const feedbackPath = path.join(reviewDir, "feedback.md");
  fs.writeFileSync(consolidationPath, `${JSON.stringify(consolidation, null, 2)}\n`, "utf8");
  fs.writeFileSync(feedbackPath, renderFeedbackMarkdown(consolidation), "utf8");

  return { ok: true, consolidationPath, feedbackPath, consolidation };
}

export function updateFindingResolution({
  targetDir = ".",
  change,
  scope = "persistent",
  reviewId,
  status,
  addressedBy,
  closedBy,
  now = new Date().toISOString(),
} = {}) {
  const cleanChange = assertSafeSegment(change, "change");
  const cleanReviewId = String(reviewId || "").trim();
  if (!cleanReviewId) {
    throw new Error("Missing required --review-id <RV-...>");
  }
  if (status !== undefined && !REVIEW_STATUS_SET.has(status)) {
    throw new Error(
      `Invalid review status '${status}': expected one of ${VALID_REVIEW_STATUSES.join(", ")}`
    );
  }
  const reviewDir = getReviewDir(targetDir, cleanChange, scope);
  const consolidationPath = path.join(reviewDir, "consolidation.json");
  if (!fs.existsSync(consolidationPath)) {
    throw new Error(`No consolidation.json found at ${consolidationPath}`);
  }
  const consolidation = JSON.parse(fs.readFileSync(consolidationPath, "utf8"));
  const record = (consolidation.records || []).find((r) => r.id === cleanReviewId);
  if (!record) {
    throw new Error(`Review record '${cleanReviewId}' not found in ${consolidationPath}`);
  }
  if (status !== undefined) record.status = status;
  if (addressedBy !== undefined) record.addressedBy = String(addressedBy).trim();
  if (closedBy !== undefined) record.closedBy = String(closedBy).trim();
  record.updatedAt = now;

  const feedbackPath = path.join(reviewDir, "feedback.md");
  fs.writeFileSync(consolidationPath, `${JSON.stringify(consolidation, null, 2)}\n`, "utf8");
  fs.writeFileSync(feedbackPath, renderFeedbackMarkdown(consolidation), "utf8");
  return { ok: true, consolidationPath, feedbackPath, record, consolidation };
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

function commitExists(root, sha) {
  try {
    execFileSync("git", ["-C", root, "cat-file", "-e", `${sha}^{commit}`], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    return true;
  } catch {
    return false;
  }
}

function hasFeedbackArtifacts(dir) {
  return (
    fs.existsSync(path.join(dir, "findings")) ||
    fs.existsSync(path.join(dir, "perspectives")) ||
    fs.existsSync(path.join(dir, "consolidation.json")) ||
    fs.existsSync(path.join(dir, "feedback.md"))
  );
}

function collectReviewTargets(root, changeFilter) {
  const targets = [];
  const docsReviews = path.join(root, "docs", "reviews");
  if (fs.existsSync(docsReviews)) {
    for (const entry of fs.readdirSync(docsReviews, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      if (changeFilter && entry.name !== changeFilter) continue;
      const dir = path.join(docsReviews, entry.name);
      if (!hasFeedbackArtifacts(dir)) continue; // Ignore guide.md-only directories (ISS-0018)
      targets.push({ change: entry.name, scope: "persistent", dir });
    }
  }
  const changesDir = path.join(root, "openspec", "changes");
  if (fs.existsSync(changesDir)) {
    for (const entry of fs.readdirSync(changesDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory() || entry.name === "archive") continue;
      if (changeFilter && entry.name !== changeFilter) continue;
      const dir = path.join(changesDir, entry.name, "evidence", "reviews");
      if (fs.existsSync(dir) && hasFeedbackArtifacts(dir)) {
        targets.push({ change: entry.name, scope: "change", dir });
      }
    }
  }
  return targets;
}

export function checkReviews({ targetDir = ".", change = null } = {}) {
  const root = path.resolve(targetDir);
  if (change && !SAFE_CHANGE_RE.test(change)) {
    return {
      ok: false,
      skipped: false,
      target: root,
      checked: 0,
      errors: [`Invalid change name '${change}'`],
    };
  }
  const targets = collectReviewTargets(root, change);
  if (targets.length === 0) {
    return { ok: true, skipped: true, target: root, checked: 0, errors: [] };
  }
  const inGit = isInsideGitRepo(root);
  const errors = [];

  for (const target of targets) {
    const relDir = path.relative(root, target.dir).replace(/\\/g, "/");
    const perspectives = loadPerspectivesFromDir(target.dir);
    for (const p of perspectives) {
      if (p.status !== "completed") {
        errors.push(
          `[Incomplete Review Perspective] ${relDir}: perspective '${p.perspective}' is '${p.status}'`
        );
      }
    }

    const findings = loadFindingsFromDir(target.dir);
    const consolidationPath = path.join(target.dir, "consolidation.json");
    if (!fs.existsSync(consolidationPath)) {
      if (findings.length > 0) {
        errors.push(
          `[Unconsolidated Review Findings] ${relDir}: ${findings.length} finding file(s) present without consolidation.json`
        );
      }
      continue;
    }

    let consolidation;
    try {
      consolidation = JSON.parse(fs.readFileSync(consolidationPath, "utf8"));
    } catch (err) {
      errors.push(`[Invalid Consolidation] ${relDir}/consolidation.json: ${err.message}`);
      continue;
    }

    const consolidatedIds = new Set();
    for (const record of consolidation.records || []) {
      for (const cid of record.commentIds || []) consolidatedIds.add(cid);
      if (record.status !== "closed") {
        errors.push(
          `[Open Review Feedback] ${relDir}: '${record.id}' is '${record.status}' (must be 'closed')`
        );
        continue;
      }
      if (!record.addressedBy || !String(record.addressedBy).trim()) {
        errors.push(
          `[Missing Addressing Commit] ${relDir}: closed record '${record.id}' is missing addressed_by commit SHA`
        );
      } else if (inGit && !commitExists(root, String(record.addressedBy).trim())) {
        errors.push(
          `[Invalid Addressing Commit] ${relDir}: '${record.id}' references nonexistent commit '${record.addressedBy}'`
        );
      }
    }

    for (const f of findings) {
      if (!consolidatedIds.has(f.commentId)) {
        errors.push(
          `[Unconsolidated Review Findings] ${relDir}: finding '${f.commentId}' is not included in consolidation.json`
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    skipped: false,
    target: root,
    checked: targets.length,
    errors,
  };
}

function locateChangeDir(root, change) {
  const cleanChange = assertSafeSegment(change, "change");
  const activeDir = path.join(root, "openspec", "changes", cleanChange);
  if (fs.existsSync(activeDir) && fs.statSync(activeDir).isDirectory()) {
    return { change: cleanChange, dir: activeDir, archived: false };
  }
  const archiveDir = path.join(root, "openspec", "changes", "archive");
  if (fs.existsSync(archiveDir)) {
    const matches = fs
      .readdirSync(archiveDir, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() &&
          (entry.name === cleanChange || entry.name.endsWith(`-${cleanChange}`))
      )
      .sort((a, b) => b.name.localeCompare(a.name));
    if (matches.length > 0) {
      return {
        change: cleanChange,
        dir: path.join(archiveDir, matches[0].name),
        archived: true,
      };
    }
  }
  return null;
}

function walkSpecMarkdown(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSpecMarkdown(full, results);
    } else if (entry.isFile() && entry.name === "spec.md") {
      results.push(full);
    }
  }
  return results;
}

function extractRequirementsAndScenarios(changeDir) {
  const specFiles = walkSpecMarkdown(path.join(changeDir, "specs"));
  const items = [];
  for (const file of specFiles) {
    const rel = path.relative(changeDir, file).replace(/\\/g, "/");
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    let currentReq = null;
    for (const line of lines) {
      const reqMatch = /^###\s+Requirement:\s*(.+)$/.exec(line.trim());
      if (reqMatch) {
        currentReq = { spec: rel, title: reqMatch[1].trim(), scenarios: [] };
        items.push(currentReq);
        continue;
      }
      const scnMatch = /^####\s+Scenario:\s*(.+)$/.exec(line.trim());
      if (scnMatch && currentReq) {
        currentReq.scenarios.push(scnMatch[1].trim());
      }
    }
  }
  return items;
}

function collectReqMappings(root, requirements, base) {
  const mappings = new Map();
  const matrixPath = path.join(root, "docs", "traceability", "matrix.md");
  if (fs.existsSync(matrixPath)) {
    const lines = fs.readFileSync(matrixPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      if (!line.startsWith("|")) continue;
      for (const req of requirements) {
        const idMatch = /^(REQ-[A-Z0-9-]+)\b/.exec(req.title);
        if (idMatch && line.includes(idMatch[1])) {
          mappings.set(req.title, line.trim());
        }
      }
    }
  }
  let changedFiles = [];
  if (base && isInsideGitRepo(root)) {
    try {
      changedFiles = execFileSync(
        "git",
        ["-C", root, "diff", "--name-only", `${base}...HEAD`],
        { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
      )
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    } catch {
      changedFiles = [];
    }
  }
  return { mappings, changedFiles };
}

export function generateReviewGuide({
  targetDir = ".",
  change,
  base = null,
  write = true,
} = {}) {
  const root = path.resolve(targetDir);
  const located = locateChangeDir(root, change);
  if (!located) {
    throw new Error(`Change '${change}' not found in openspec/changes/ or openspec/changes/archive/`);
  }

  const proposalPath = path.join(located.dir, "proposal.md");
  const proposalText = fs.existsSync(proposalPath) ? fs.readFileSync(proposalPath, "utf8") : "";
  const issueId = proposalText ? findProposalIssueLine(proposalText) : null;
  const requirements = extractRequirementsAndScenarios(located.dir);
  const { mappings, changedFiles } = collectReqMappings(root, requirements, base);

  const guidePath = path.join(root, "docs", "reviews", located.change, "guide.md");
  const guideDir = path.dirname(guidePath);
  const relChangeDir = path.relative(root, located.dir).replace(/\\/g, "/");
  const relProposalFromGuide = path.relative(guideDir, proposalPath).replace(/\\/g, "/");
  const designPath = path.join(located.dir, "design.md");
  const relDesignFromGuide = path.relative(guideDir, designPath).replace(/\\/g, "/");
  const evidenceIndexPath = path.join(located.dir, "evidence", "index.md");
  const relEvidenceIndex = path.relative(root, evidenceIndexPath).replace(/\\/g, "/");
  const relEvidenceIndexFromGuide = path.relative(guideDir, evidenceIndexPath).replace(/\\/g, "/");
  const hasEvidenceIndex = fs.existsSync(evidenceIndexPath);

  const prSnippetLines = [
    `## Summary`,
    ``,
    `- Change: \`${located.change}\`${issueId ? ` (${issueId})` : ""}`,
    `- Review Guide: \`docs/reviews/${located.change}/guide.md\``,
    `- Evidence Index: \`${relEvidenceIndex}\``,
    `- Review Mode: \`HITL\` (adjust to \`HOTL\` / \`HOOTL\` as appropriate)`,
  ];

  const lines = [
    `# Human Review Guide: ${located.change}`,
    "",
    `- **Issue**: ${issueId ? `\`${issueId}\`` : "_Not declared_"}`,
    `- **Change**: \`${located.change}\` (${located.archived ? "archived" : "active"})`,
    `- **Change Directory**: \`${relChangeDir}\``,
    `- **Base Branch**: ${base ? `\`${base}\`` : "_Default configured base branch_"}`,
    `- **PR Posting**: File-only (manual summary paste; never auto-posted to GitHub)`,
    "",
    "## Recommended Reading Order",
    "",
    `1. Proposal: ${fs.existsSync(proposalPath) ? `[proposal.md](${relProposalFromGuide})` : `\`${relChangeDir}/proposal.md\``}`,
    `2. Delta Specs: \`${relChangeDir}/specs/\``,
    `3. Design: ${fs.existsSync(designPath) ? `[design.md](${relDesignFromGuide})` : `\`${relChangeDir}/design.md\``}`,
    `4. Verification Evidence: ${hasEvidenceIndex ? `[evidence/index.md](${relEvidenceIndexFromGuide})` : `\`${relEvidenceIndex}\` (not yet generated)`}`,
    "5. Implementation & Test Diff",
    "",
    "## Requirements & Scenarios",
    "",
  ];

  if (requirements.length === 0) {
    lines.push("_No requirements found under `specs/`._");
  } else {
    for (const req of requirements) {
      lines.push(`- **${req.title}** (\`${req.spec}\`)`);
      for (const scn of req.scenarios) {
        lines.push(`  - Scenario: ${scn}`);
      }
    }
  }

  lines.push("", "## Requirement-to-File Mapping", "");
  if (mappings.size > 0) {
    for (const [reqTitle, row] of mappings.entries()) {
      lines.push(`- \`${reqTitle}\`: ${row}`);
    }
  } else if (changedFiles.length > 0) {
    lines.push(`Changed files relative to \`${base}\`:`);
    for (const f of changedFiles) {
      lines.push(`- \`${f}\``);
    }
  } else {
    lines.push("_No traceability matrix row or `--base` diff supplied._");
  }

  lines.push(
    "",
    "## Verification Evidence",
    "",
    hasEvidenceIndex
      ? `- Index: [evidence/index.md](${relEvidenceIndexFromGuide})`
      : `- Expected path: \`${relEvidenceIndex}\` (run \`ai-ddd evidence --index --change ${located.change}\`)`,
    "",
    "## Review Checkpoints",
    "",
    "### CI-Delegated Mechanical Checks",
    "",
    "Do not manually re-check these items unless CI failed or was skipped:",
    "- OpenSpec schema validation (`openspec validate --strict` and `openspec validate --specs`)",
    "- Translation header hashes (`ai-ddd verify --profile docs`)",
    "- Glossary consistency (`ai-ddd glossary --check`)",
    "- Roadmap consistency & base sync (`ai-ddd roadmap --check`)",
    "- Evidence layout & freshness (`ai-ddd evidence --check`)",
    "- Relative Markdown links & `AGENTS.md`/`CLAUDE.md` parity",
    "- Layer dependencies, branchless `drivers/`, and spec leakage checks",
    "",
    "### Human-Focused Review Checklist",
    "",
    "- [ ] Specification intent matches the agreed Issue goals and edge cases",
    "- [ ] Ubiquitous Language terms are accurate and consistent across code and docs",
    "- [ ] Business trade-offs, security boundaries, and rollback safety are acceptable",
    "- [ ] Translation meaning (`.ja.md` / `i18n/ja/`) accurately reflects base-language intent",
    "- [ ] Test scenarios cover real failure modes rather than trivial assertions",
    "",
    "## Collapsed Generated Artifacts Note",
    "",
    "Deterministic generated files (`docs/roadmap.md`, `docs/roadmap.ja.md`, `docs/traceability/matrix.md`, `examples/*/docs/traceability/matrix.md`) are collapsed via `.gitattributes` (`linguist-generated=true`). Review source files instead and rely on CI freshness gates.",
    "",
    "## Compact PR Body Summary",
    "",
    "```markdown",
    ...prSnippetLines,
    "```",
    ""
  );

  const markdown = lines.join("\n");
  if (write) {
    fs.mkdirSync(guideDir, { recursive: true });
    fs.writeFileSync(guidePath, markdown, "utf8");
  }
  return {
    ok: true,
    change: located.change,
    archived: located.archived,
    issueId,
    guidePath,
    markdown,
    prSnippet: prSnippetLines.join("\n"),
    requirementCount: requirements.length,
    hasEvidenceIndex,
  };
}
