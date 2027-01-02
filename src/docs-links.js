import fs from "node:fs";
import path from "node:path";
import { parseHeadingAnchors } from "./glossary.js";

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "target",
  "__pycache__",
  ".venv",
  "dist",
  "coverage",
  "archive",
]);

function walkMarkdownFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdownFiles(full, results);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results;
}

function isExternalOrPlaceholder(target) {
  if (!target) return true;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) return true;
  if (target.includes("<") || target.includes(">")) return true;
  return false;
}

function decodeSafe(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function maskCodePreservingLines(content) {
  const lines = content.split(/\r?\n/);
  const masked = [];
  let inFence = null;
  for (const line of lines) {
    const fenceMatch = /^(`{3,}|~{3,})/.exec(line.trimStart());
    if (inFence) {
      masked.push("");
      if (fenceMatch && fenceMatch[1][0] === inFence[0] && fenceMatch[1].length >= inFence.length) {
        inFence = null;
      }
      continue;
    }
    if (fenceMatch) {
      inFence = fenceMatch[1];
      masked.push("");
      continue;
    }
    // Mask inline code spans with spaces of identical length so columns stay sane.
    masked.push(line.replace(/`[^`]*`/g, (m) => " ".repeat(m.length)));
  }
  return masked;
}

export function collectScopedMarkdownFiles(root, scopes = ["README", "docs", "openspec/specs", "examples"]) {
  const absRoot = path.resolve(root);
  const seen = new Set();
  const files = [];
  const add = (abs) => {
    const resolved = path.resolve(abs);
    if (seen.has(resolved)) return;
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return;
    seen.add(resolved);
    files.push(resolved);
  };

  for (const scope of scopes) {
    if (scope === "README") {
      for (const name of ["README.md", "README.ja.md", "AGENTS.md", "AGENTS.ja.md", "CLAUDE.md", "CLAUDE.ja.md"]) {
        add(path.join(absRoot, name));
      }
    } else if (scope === "examples") {
      for (const ex of ["typescript", "python", "go", "rust"]) {
        const exDir = path.join(absRoot, "examples", ex);
        if (!fs.existsSync(exDir)) continue;
        for (const f of walkMarkdownFiles(exDir)) add(f);
      }
    } else {
      const target = path.join(absRoot, scope);
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        add(target);
      } else {
        for (const f of walkMarkdownFiles(target)) add(f);
      }
    }
  }
  return files.sort();
}

export function checkDocsLinks(targetDir = ".", { scopes = ["README", "docs", "openspec/specs", "examples"] } = {}) {
  const absRoot = path.resolve(targetDir);
  const files = collectScopedMarkdownFiles(absRoot, scopes);
  const errors = [];
  const anchorCache = new Map();
  const rootWithSep = absRoot.endsWith(path.sep) ? absRoot : `${absRoot}${path.sep}`;

  const getAnchors = (absFile) => {
    if (!anchorCache.has(absFile)) {
      const raw = fs.readFileSync(absFile, "utf8");
      const masked = maskCodePreservingLines(raw).join("\n");
      anchorCache.set(absFile, parseHeadingAnchors(masked));
    }
    return anchorCache.get(absFile);
  };

  const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;

  for (const absFile of files) {
    const relFile = path.relative(absRoot, absFile).replace(/\\/g, "/");
    const raw = fs.readFileSync(absFile, "utf8");
    const maskedLines = maskCodePreservingLines(raw);

    for (let i = 0; i < maskedLines.length; i++) {
      const lineNum = i + 1;
      const line = maskedLines[i];
      linkRe.lastIndex = 0;
      let match;
      while ((match = linkRe.exec(line)) !== null) {
        if (match.index > 0 && line[match.index - 1] === "!") continue;
        const rawTarget = match[1].trim();
        const target = rawTarget.split(/\s+/)[0].replace(/^<|>$/g, "");
        if (isExternalOrPlaceholder(target)) continue;

        if (target.startsWith("#")) {
          const anchor = decodeSafe(target.slice(1));
          if (anchor && !getAnchors(absFile).has(anchor)) {
            errors.push(
              `[Broken Doc Anchor] ${relFile}:${lineNum}: '#${anchor}' does not match any heading`
            );
          }
          continue;
        }

        const hashIdx = target.indexOf("#");
        const filePart = hashIdx === -1 ? target : target.slice(0, hashIdx);
        const rawAnchor = hashIdx === -1 ? "" : target.slice(hashIdx + 1);
        if (!filePart) continue;

        const decodedFile = decodeSafe(filePart);
        const resolved = path.resolve(path.dirname(absFile), decodedFile);
        if (resolved !== absRoot && !resolved.startsWith(rootWithSep)) {
          errors.push(
            `[Broken Doc Link] ${relFile}:${lineNum}: '${target}' resolves outside repository root`
          );
          continue;
        }
        if (!fs.existsSync(resolved)) {
          errors.push(
            `[Broken Doc Link] ${relFile}:${lineNum}: '${target}' does not exist`
          );
          continue;
        }
        if (rawAnchor && resolved.toLowerCase().endsWith(".md")) {
          const anchor = decodeSafe(rawAnchor);
          if (anchor && !getAnchors(resolved).has(anchor)) {
            const relTarget = path.relative(absRoot, resolved).replace(/\\/g, "/");
            errors.push(
              `[Broken Doc Anchor] ${relFile}:${lineNum}: '${target}' anchor '#${anchor}' not found in ${relTarget}`
            );
          }
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    filesChecked: files.length,
    errors,
  };
}
