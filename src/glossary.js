import fs from "node:fs";
import path from "node:path";
import { computeFileSha256, parseTranslationHeader } from "./i18n.js";

export const REQUIRED_TERM_IDS = [
  "USDM",
  "Request",
  "Issue",
  "Requirement Specification",
  "Design",
];

const TERM_ID_HEADER_RE = /^\|\s*Term ID\s*\|/;

function splitTableRow(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) return [];
  return trimmed.slice(1, -1).split("|").map((cell) => cell.trim());
}

export function parseTermIds(content) {
  const ids = new Set();
  let inTermTable = false;

  for (const line of content.split(/\r?\n/)) {
    if (TERM_ID_HEADER_RE.test(line)) {
      inTermTable = true;
      continue;
    }
    if (!inTermTable) continue;

    if (!line.trim().startsWith("|")) {
      inTermTable = false;
      continue;
    }

    const cells = splitTableRow(line);
    if (cells.length === 0) continue;
    const first = cells[0];
    if (/^:?-{3,}:?$/.test(first)) continue;
    const id = first.replace(/^`+|`+$/g, "").trim();
    if (id && id !== "Term ID") ids.add(id);
  }

  return ids;
}

export function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

export function parseHeadingAnchors(content) {
  const anchors = new Set();
  const counts = new Map();

  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^(#{1,6})\s+(.*)$/);
    if (!match) continue;
    const text = match[2].trim().replace(/\s+#+\s*$/, "");
    const base = slugifyHeading(text);
    if (!base) continue;

    if (counts.has(base)) {
      const next = counts.get(base);
      anchors.add(`${base}-${next}`);
      counts.set(base, next + 1);
    } else {
      counts.set(base, 1);
      anchors.add(base);
    }
  }

  return anchors;
}

function stripCodeBlocks(content) {
  return content
    .replace(/```[\s\S]*?```/g, "")
    .replace(/~~~[\s\S]*?~~~/g, "")
    .replace(/`[^`\n]*`/g, "");
}

function isExternalTarget(target) {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target);
}

function extractLinks(content) {
  const links = [];
  const re = /\[([^\]]*)\]\(([^)]+)\)/g;
  let match;
  while ((match = re.exec(content)) !== null) {
    if (match.index > 0 && content[match.index - 1] === "!") continue;
    const raw = match[2].trim();
    const target = raw.split(/\s+/)[0].replace(/^<|>$/g, "");
    links.push({ raw, target });
  }
  return links;
}

function verifyFileLinks(absFile, relFile, root, errors) {
  const content = stripCodeBlocks(fs.readFileSync(absFile, "utf8"));
  const fileAnchors = parseHeadingAnchors(content);

  for (const { raw, target } of extractLinks(content)) {
    if (!target || isExternalTarget(target)) continue;

    if (target.startsWith("#")) {
      const anchor = decodeAnchor(target.slice(1));
      if (anchor && !fileAnchors.has(anchor)) {
        errors.push(
          `[Broken Glossary Anchor] ${relFile}: '${raw}' does not match a heading in ${relFile}`
        );
      }
      continue;
    }

    const [filePart, rawAnchor = ""] = target.split("#", 2);
    if (!filePart) continue;

    let decodedFile = filePart;
    try {
      decodedFile = decodeURIComponent(filePart);
    } catch {
      // Keep the raw path when it is not valid percent-encoding.
    }

    const resolved = path.resolve(path.dirname(absFile), decodedFile);
    const rootWithSep = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
    if (resolved !== root && !resolved.startsWith(rootWithSep)) {
      errors.push(
        `[Glossary Link Outside Target] ${relFile}: '${raw}' resolves outside ${root}`
      );
      continue;
    }

    if (!fs.existsSync(resolved)) {
      errors.push(`[Broken Glossary Link] ${relFile}: '${raw}' does not resolve to a file`);
      continue;
    }

    if (rawAnchor && resolved.toLowerCase().endsWith(".md")) {
      const anchor = decodeAnchor(rawAnchor);
      const targetContent = stripCodeBlocks(fs.readFileSync(resolved, "utf8"));
      if (anchor && !parseHeadingAnchors(targetContent).has(anchor)) {
        errors.push(
          `[Broken Glossary Anchor] ${relFile}: '${raw}' does not match a heading in ${path.relative(root, resolved).replace(/\\/g, "/")}`
        );
      }
    }
  }
}

function decodeAnchor(anchor) {
  try {
    return decodeURIComponent(anchor);
  } catch {
    return anchor;
  }
}

export function verifyGlossary(targetDir) {
  const root = path.resolve(targetDir);
  const masterRel = "docs/glossary.md";
  const jaRel = "docs/glossary.ja.md";
  const masterPath = path.join(root, masterRel);
  const jaPath = path.join(root, jaRel);

  if (!fs.existsSync(masterPath)) {
    return {
      ok: true,
      skipped: true,
      target: root,
      terms: { english: 0, japanese: 0 },
      errors: [],
    };
  }

  const errors = [];
  const masterContent = fs.readFileSync(masterPath, "utf8");
  const englishIds = parseTermIds(masterContent);
  const japaneseIds = new Set();

  for (const id of REQUIRED_TERM_IDS) {
    if (!englishIds.has(id)) {
      errors.push(`[Missing Required Term] ${masterRel}: '${id}' is not defined`);
    }
  }

  if (!fs.existsSync(jaPath)) {
    errors.push(
      `[Missing Glossary Translation] ${jaRel}: required Japanese sibling is missing`
    );
  } else {
    const jaContent = fs.readFileSync(jaPath, "utf8");
    for (const id of parseTermIds(jaContent)) japaneseIds.add(id);

    for (const id of englishIds) {
      if (!japaneseIds.has(id)) {
        errors.push(`[Term Missing in Japanese Glossary] ${jaRel}: '${id}' is not defined`);
      }
    }
    for (const id of japaneseIds) {
      if (!englishIds.has(id)) {
        errors.push(`[Term Missing in English Glossary] ${masterRel}: '${id}' is not defined`);
      }
    }

    const header = parseTranslationHeader(jaContent);
    if (!header) {
      errors.push(
        `[Missing Translation Header] ${jaRel}: missing ai-ddd-translation metadata comment`
      );
    } else {
      if (header.locale.toLowerCase() !== "ja") {
        errors.push(
          `[Translation Locale Mismatch] ${jaRel}: header locale '${header.locale}' must be 'ja'`
        );
      }

      const sourceAbs = path.resolve(path.dirname(jaPath), header.source);
      if (!fs.existsSync(sourceAbs)) {
        errors.push(
          `[Orphan Glossary Translation] ${jaRel}: master '${header.source}' does not exist`
        );
      } else {
        if (path.resolve(sourceAbs) !== path.resolve(masterPath)) {
          errors.push(
            `[Glossary Translation Source Mismatch] ${jaRel}: source '${header.source}' must resolve to ${masterRel}`
          );
        }
        const actualHash = computeFileSha256(sourceAbs);
        if (actualHash !== header.sha256) {
          errors.push(
            `[Stale Glossary Translation] ${jaRel}: master '${header.source}' changed (expected ${header.sha256.slice(0, 8)}, actual ${actualHash.slice(0, 8)})`
          );
        }
      }
    }
  }

  verifyFileLinks(masterPath, masterRel, root, errors);
  if (fs.existsSync(jaPath)) {
    verifyFileLinks(jaPath, jaRel, root, errors);
  }

  checkDeprecatedLocalizationPhrases(root, errors);

  return {
    ok: errors.length === 0,
    skipped: false,
    target: root,
    terms: { english: englishIds.size, japanese: japaneseIds.size },
    errors,
  };
}

const DEPRECATED_LOCALE_PHRASES = [
  { label: "英語マスター", regex: /英語マスター/ },
  { label: "English master", regex: /\bEnglish master\b/i },
];

function collectActiveDocFiles(root) {
  const absRoot = path.resolve(root);
  const seen = new Set();
  const files = [];
  const addFile = (abs) => {
    const resolved = path.resolve(abs);
    if (seen.has(resolved)) return;
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return;
    seen.add(resolved);
    files.push({
      abs: resolved,
      rel: path.relative(absRoot, resolved).replace(/\\/g, "/"),
    });
  };
  const walkMarkdown = (dir, { skipArchiveChanges = false } = {}) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (skipArchiveChanges && entry.name === "archive") continue;
        walkMarkdown(full);
      } else if (entry.name.endsWith(".md")) {
        addFile(full);
      }
    }
  };

  for (const rel of [
    "README.md",
    "README.ja.md",
    "AGENTS.md",
    "AGENTS.ja.md",
    "CLAUDE.md",
    "CLAUDE.ja.md",
  ]) {
    addFile(path.join(absRoot, rel));
  }
  walkMarkdown(path.join(absRoot, "docs"));
  walkMarkdown(path.join(absRoot, "openspec", "specs"));
  walkMarkdown(path.join(absRoot, "openspec", "changes"), { skipArchiveChanges: true });

  files.sort((a, b) => a.rel.localeCompare(b.rel));
  return files;
}

export function checkDeprecatedLocalizationPhrases(root, errors = []) {
  for (const { abs, rel } of collectActiveDocFiles(root)) {
    const content = stripCodeBlocks(fs.readFileSync(abs, "utf8"));
    for (const phrase of DEPRECATED_LOCALE_PHRASES) {
      if (phrase.regex.test(content)) {
        errors.push(
          `[Deprecated Terminology] ${rel}: contains deprecated phrase '${phrase.label}' (use 'English base' / '英語基調')`
        );
      }
    }
  }
  return errors;
}
