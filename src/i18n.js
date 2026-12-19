import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const HEADER_REGEX =
  /^<!--\s*ai-ddd-translation:\s*source=([^\s]+)\s+sha256=([a-f0-9]{64})\s+locale=([^\s]+)\s*-->/i;

export function computeFileSha256(filePath) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex");
}

export function formatTranslationHeader({ source, sha256, locale }) {
  return `<!-- ai-ddd-translation: source=${source} sha256=${sha256} locale=${locale} -->`;
}

export function parseTranslationHeader(content) {
  const firstLine = content.split(/\r?\n/, 1)[0] || "";
  const m = firstLine.match(HEADER_REGEX);
  if (!m) return null;
  return { source: m[1], sha256: m[2].toLowerCase(), locale: m[3] };
}

export function resolveBaseForTranslation(absTarget, absTranslation) {
  const rel = path.relative(absTarget, absTranslation).replace(/\\/g, "/");
  const changeMatch = rel.match(
    /^(openspec\/changes\/(?:archive\/[^/]+|[^/]+))\/i18n\/([^/]+)\/(.+)$/
  );
  if (changeMatch) {
    const [, changeDir, locale, innerRel] = changeMatch;
    return {
      baseAbs: path.join(absTarget, changeDir, innerRel),
      locale,
      relSource: path.posix.relative(path.posix.dirname(rel), `${changeDir}/${innerRel}`),
    };
  }
  const siblingMatch = rel.match(/^(.+)\.([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*)\.md$/);
  if (siblingMatch) {
    const [, base, locale] = siblingMatch;
    const baseRel = `${base}.md`;
    return {
      baseAbs: path.join(absTarget, baseRel),
      locale,
      relSource: path.posix.basename(baseRel),
    };
  }
  return null;
}

export const resolveMasterForTranslation = resolveBaseForTranslation;

export function stampTranslationFile(targetDir, translationFile) {
  const absTarget = path.resolve(targetDir);
  const absTranslation = path.isAbsolute(translationFile)
    ? translationFile
    : path.resolve(absTarget, translationFile);

  if (!fs.existsSync(absTranslation)) {
    throw new Error(`Translation file not found: ${absTranslation}`);
  }
  const resolved = resolveBaseForTranslation(absTarget, absTranslation);
  if (!resolved) {
    throw new Error(
      `Cannot infer base document for '${translationFile}'. Expected i18n/<locale>/... or <name>.<locale>.md`
    );
  }
  if (!fs.existsSync(resolved.baseAbs)) {
    throw new Error(`Base document not found: ${resolved.baseAbs}`);
  }

  const sha256 = computeFileSha256(resolved.baseAbs);
  const header = formatTranslationHeader({
    source: resolved.relSource,
    sha256,
    locale: resolved.locale,
  });

  const existing = fs.readFileSync(absTranslation, "utf8");
  const lines = existing.split(/\r?\n/);
  let updated;
  if (HEADER_REGEX.test(lines[0] || "")) {
    lines[0] = header;
    updated = lines.join("\n");
  } else {
    updated = `${header}\n\n${existing}`;
  }
  fs.writeFileSync(absTranslation, updated, "utf8");
  return { translation: absTranslation, base: resolved.baseAbs, sha256, locale: resolved.locale };
}

function listMarkdownFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listMarkdownFiles(full, results);
    } else if (entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results;
}

function isSiblingTranslation(rel) {
  return /\.[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*\.md$/.test(rel);
}

function toLocaleSpec(localeConfig) {
  if (localeConfig && typeof localeConfig === "object") {
    return {
      base: localeConfig.base || "en",
      supported: Array.isArray(localeConfig.supported) ? localeConfig.supported : [],
    };
  }
  if (typeof localeConfig === "string") {
    return {
      base: "en",
      supported: localeConfig && localeConfig.toLowerCase() !== "en" ? [localeConfig] : [],
    };
  }
  return { base: "en", supported: [] };
}

export function verifyTranslations(absTarget, localeConfig) {
  const { base, supported } = toLocaleSpec(localeConfig);
  const errors = [];

  const checkTranslation = (transAbs, expectedLocale) => {
    const rel = path.relative(absTarget, transAbs).replace(/\\/g, "/");
    if (expectedLocale && expectedLocale.toLowerCase() === base.toLowerCase()) {
      errors.push(
        `[Redundant Base Translation] ${rel}: derived translation locale '${expectedLocale}' matches base locale '${base}'`
      );
      return;
    }
    const content = fs.readFileSync(transAbs, "utf8");
    const header = parseTranslationHeader(content);
    if (!header) {
      errors.push(`[Missing Translation Header] ${rel}: missing ai-ddd-translation metadata comment`);
      return;
    }
    if (expectedLocale && header.locale.toLowerCase() !== expectedLocale.toLowerCase()) {
      errors.push(
        `[Translation Locale Mismatch] ${rel}: header locale '${header.locale}' does not match path locale '${expectedLocale}'`
      );
    }
    const baseAbs = path.resolve(path.dirname(transAbs), header.source);
    if (!fs.existsSync(baseAbs)) {
      errors.push(`[Orphan Translation] ${rel}: base '${header.source}' does not exist`);
      return;
    }
    const actualHash = computeFileSha256(baseAbs);
    if (actualHash !== header.sha256) {
      errors.push(
        `[Stale Translation] ${rel}: base '${header.source}' changed (expected ${header.sha256.slice(0, 8)}, actual ${actualHash.slice(0, 8)})`
      );
    }
  };

  // Persistent docs: docs/domain, docs/testing, openspec/specs
  const persistentBaseDocs = [];
  for (const sub of ["docs/domain", "docs/testing", "openspec/specs"]) {
    for (const file of listMarkdownFiles(path.join(absTarget, sub))) {
      const rel = path.relative(absTarget, file).replace(/\\/g, "/");
      const m = rel.match(/\.([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*)\.md$/);
      if (m) {
        checkTranslation(file, m[1]);
      } else {
        persistentBaseDocs.push(file);
      }
    }
  }

  // Active changes
  const changesRoot = path.join(absTarget, "openspec", "changes");
  const changeBaseDocs = [];
  if (fs.existsSync(changesRoot)) {
    for (const entry of fs.readdirSync(changesRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === "archive") continue;
      const changeDir = path.join(changesRoot, entry.name);
      for (const file of listMarkdownFiles(changeDir)) {
        const relFromChange = path.relative(changeDir, file).replace(/\\/g, "/");
        const i18nMatch = relFromChange.match(/^i18n\/([^/]+)\//);
        if (i18nMatch) {
          checkTranslation(file, i18nMatch[1]);
        } else if (
          relFromChange === "proposal.md" ||
          relFromChange === "design.md" ||
          relFromChange === "test-plan.md" ||
          relFromChange.startsWith("specs/")
        ) {
          changeBaseDocs.push({ changeDir, file, relFromChange });
        }
      }
    }
  }

  for (const loc of supported) {
    if (!loc || loc.toLowerCase() === base.toLowerCase()) continue;
    for (const baseDoc of persistentBaseDocs) {
      const expected = baseDoc.replace(/\.md$/, `.${loc}.md`);
      if (!fs.existsSync(expected)) {
        const relExp = path.relative(absTarget, expected).replace(/\\/g, "/");
        errors.push(`[Missing Translation] ${relExp} (required for supported locale '${loc}')`);
      }
    }
    for (const { changeDir, relFromChange } of changeBaseDocs) {
      const expected = path.join(changeDir, "i18n", loc, relFromChange);
      if (!fs.existsSync(expected)) {
        const relExp = path.relative(absTarget, expected).replace(/\\/g, "/");
        errors.push(`[Missing Translation] ${relExp} (required for supported locale '${loc}')`);
      }
    }
  }

  return errors;
}

export function extractCatalogKeys(code) {
  const keys = new Set();
  const stripped = code
    .replace(/\/\/.*$/gm, "")
    .replace(/#.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  const patterns = [
    /["']([a-zA-Z0-9_.-]+)["']\s*:/g,
    /\(\s*["']([a-zA-Z0-9_.-]+)["']\s*,/g,
    /(?:^|[{,])\s*([a-zA-Z0-9_]+)\s*:\s*["'`]/gm,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(stripped)) !== null) {
      keys.add(m[1]);
    }
  }
  return keys;
}

const CATALOG_SOURCE_EXTENSIONS = new Set([".ts", ".mts", ".js", ".mjs", ".py", ".go", ".rs"]);
const CATALOG_NON_LOCALE_FILES = new Set(["mod.rs", "__init__.py", "index.ts", "index.js"]);

function collectCatalogDirs(root) {
  const dirs = [];
  const visit = (dir) => {
    let hasLocaleFile = false;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        visit(path.join(dir, entry.name));
      } else if (
        !CATALOG_NON_LOCALE_FILES.has(entry.name) &&
        CATALOG_SOURCE_EXTENSIONS.has(path.extname(entry.name))
      ) {
        hasLocaleFile = true;
      }
    }
    if (hasLocaleFile) dirs.push(dir);
  };
  visit(root);
  return dirs;
}

export function verifyUiCatalogs(absTarget, localeConfig) {
  const { base, supported } = toLocaleSpec(localeConfig);
  const errors = [];
  const candidates = [];
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (["node_modules", ".git", "target", "__pycache__", ".venv", "dist"].includes(e.name)) continue;
      const full = path.join(d, e.name);
      if (e.isDirectory()) {
        // presentation/i18n/ (either catalogs directly under it or under <resource>/ subfolders)
        if (e.name === "i18n" && /(^|\/)(src|internal)\/presentation\/i18n$/.test(full.replace(/\\/g, "/"))) {
          candidates.push(full);
        } else {
          walk(full);
        }
      }
    }
  };
  walk(absTarget);

  for (const i18nRoot of candidates) {
    for (const i18nDir of collectCatalogDirs(i18nRoot)) {
      const localeFiles = new Map();
      for (const entry of fs.readdirSync(i18nDir, { withFileTypes: true })) {
        if (!entry.isFile()) continue;
        if (CATALOG_NON_LOCALE_FILES.has(entry.name)) continue;
        const ext = path.extname(entry.name);
        if (!CATALOG_SOURCE_EXTENSIONS.has(ext)) continue;
        const loc = path.basename(entry.name, ext);
        localeFiles.set(loc.toLowerCase(), { locale: loc, filePath: path.join(i18nDir, entry.name) });
      }
      if (localeFiles.size === 0) continue;

      const relDir = path.relative(absTarget, i18nDir).replace(/\\/g, "/");
      for (const loc of supported) {
        if (loc && loc.toLowerCase() !== base.toLowerCase() && !localeFiles.has(loc.toLowerCase())) {
          errors.push(`[Missing UI Catalog] ${relDir}: missing catalog for supported locale '${loc}'`);
        }
      }

      const baseEntry = localeFiles.get(base.toLowerCase());
      if (!baseEntry) {
        errors.push(`[Missing UI Catalog] ${relDir}: base '${base}' catalog is required`);
        continue;
      }
      const baseKeys = extractCatalogKeys(fs.readFileSync(baseEntry.filePath, "utf8"));

      for (const [locKey, { filePath }] of localeFiles.entries()) {
        if (locKey === base.toLowerCase()) continue;
        const locKeys = extractCatalogKeys(fs.readFileSync(filePath, "utf8"));
        const relFile = path.relative(absTarget, filePath).replace(/\\/g, "/");
        for (const k of baseKeys) {
          if (!locKeys.has(k)) {
            errors.push(`[I18n Catalog Mismatch] ${relFile}: missing key '${k}' present in '${base}' catalog`);
          }
        }
        for (const k of locKeys) {
          if (!baseKeys.has(k)) {
            errors.push(`[I18n Catalog Mismatch] ${relFile}: extra key '${k}' not present in '${base}' catalog`);
          }
        }
      }
    }
  }

  return errors;
}
