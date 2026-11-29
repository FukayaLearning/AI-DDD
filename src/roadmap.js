import fs from "node:fs";
import path from "node:path";

export const ISSUE_ID_RE = /^(ISS|ISS2)-(\d{4,})-(CHORE|FEATURE|HOTFIX)$/;
export const ISSUE_FILE_RE = /^(ISS|ISS2)-(\d{4,})-(CHORE|FEATURE|HOTFIX)\.md$/;

export const STATUSES = ["ready", "proposed", "review", "done", "hold", "rejected"];
export const CATEGORIES = ["BUG", "QUAL", "DOC", "LOC", "ARCH", "TOOL"];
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
    change: data.change || "",
    source: data.source || "",
    title: data.title || "",
    titleJa: data.title_ja || "",
    body,
    errors,
  };
}
