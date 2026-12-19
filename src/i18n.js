import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { loadProjectConfig } from "./config.js";

const HEADER_REGEX =
  /^<!--\s*ai-ddd-translation:\s*source=([^\s]+)\s+sha256=([a-f0-9]{64})\s+locale=([^\s]+)\s*-->/i;

export const CATALOG_LOCK_FILENAME = "translations.lock.json";
const CATALOG_SOURCE_EXTENSIONS = new Set([".ts", ".mts", ".js", ".mjs", ".py", ".go", ".rs"]);
const CATALOG_NON_LOCALE_FILES = new Set([
  "mod.rs",
  "__init__.py",
  "index.ts",
  "index.js",
  CATALOG_LOCK_FILENAME,
]);

export function computeContentSha256(content) {
  const raw = String(content).replace(/\r\n/g, "\n");
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex");
}

export function computeFileSha256(filePath) {
  return computeContentSha256(fs.readFileSync(filePath, "utf8"));
}

export function formatCatalogLock(lockObj) {
  const sorted = {};
  for (const key of Object.keys(lockObj).sort((a, b) => a.localeCompare(b))) {
    sorted[key] = {
      source: lockObj[key].source,
      sha256: lockObj[key].sha256,
    };
  }
  return `${JSON.stringify(sorted, null, 2)}\n`;
}

export function buildCatalogLockContent(baseFilename, baseContent, supportedLocales) {
  const sha256 = computeContentSha256(baseContent);
  const lock = {};
  for (const loc of supportedLocales) {
    if (!loc) continue;
    lock[loc] = { source: baseFilename, sha256 };
  }
  return formatCatalogLock(lock);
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

function isUiCatalogFile(absTarget, absFile) {
  const rel = path.relative(absTarget, absFile).replace(/\\/g, "/");
  if (!/(^|\/)(src|internal)\/presentation\/i18n\/(.+)$/.test(rel)) {
    return false;
  }
  const fileName = path.basename(absFile);
  if (CATALOG_NON_LOCALE_FILES.has(fileName)) {
    return false;
  }
  return CATALOG_SOURCE_EXTENSIONS.has(path.extname(fileName));
}

function findBaseCatalogFile(dir, base, preferredExt) {
  const preferred = path.join(dir, `${base}${preferredExt}`);
  if (fs.existsSync(preferred)) {
    return preferred;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || CATALOG_NON_LOCALE_FILES.has(entry.name)) continue;
    const ext = path.extname(entry.name);
    if (!CATALOG_SOURCE_EXTENSIONS.has(ext)) continue;
    if (path.basename(entry.name, ext).toLowerCase() === base.toLowerCase()) {
      return path.join(dir, entry.name);
    }
  }
  return null;
}

function stampCatalogFile(absTarget, absTranslation) {
  const ext = path.extname(absTranslation);
  const locale = path.basename(absTranslation, ext);
  const dir = path.dirname(absTranslation);
  const loadedCfg = loadProjectConfig(absTarget);
  if (loadedCfg.error) {
    throw new Error(`Invalid ai-ddd.config.json: ${loadedCfg.error}`);
  }
  const base = loadedCfg.config?.locale?.base || "en";

  if (locale.toLowerCase() === base.toLowerCase()) {
    throw new Error(
      `Cannot stamp base UI catalog '${path.basename(absTranslation)}' (base locale is '${base}')`
    );
  }

  const baseAbs = findBaseCatalogFile(dir, base, ext);
  if (!baseAbs) {
    throw new Error(`Base UI catalog not found in ${dir} (expected '${base}${ext}')`);
  }

  const lockPath = path.join(dir, CATALOG_LOCK_FILENAME);
  let lock = {};
  if (fs.existsSync(lockPath)) {
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    } catch (err) {
      throw new Error(`Invalid catalog lock '${lockPath}': ${err.message}`);
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`Invalid catalog lock '${lockPath}': expected a JSON object`);
    }
    lock = { ...parsed };
  }

  for (const existingKey of Object.keys(lock)) {
    if (existingKey.toLowerCase() === locale.toLowerCase()) {
      delete lock[existingKey];
    }
  }
  const sha256 = computeFileSha256(baseAbs);
  lock[locale] = {
    source: path.basename(baseAbs),
    sha256,
  };
  fs.writeFileSync(lockPath, formatCatalogLock(lock), "utf8");
  return {
    kind: "catalog",
    translation: absTranslation,
    lock: lockPath,
    base: baseAbs,
    sha256,
    locale,
  };
}

export function stampTranslationFile(targetDir, translationFile) {
  const absTarget = path.resolve(targetDir);
  const absTranslation = path.isAbsolute(translationFile)
    ? translationFile
    : path.resolve(absTarget, translationFile);

  if (!fs.existsSync(absTranslation)) {
    throw new Error(`Translation file not found: ${absTranslation}`);
  }
  if (isUiCatalogFile(absTarget, absTranslation)) {
    return stampCatalogFile(absTarget, absTranslation);
  }
  const resolved = resolveBaseForTranslation(absTarget, absTranslation);
  if (!resolved) {
    throw new Error(
      `Cannot infer base document or UI catalog for '${translationFile}'. Expected i18n/<locale>/..., <name>.<locale>.md, or presentation/i18n/.../<locale>.<ext>`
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
  return {
    kind: "document",
    translation: absTranslation,
    base: resolved.baseAbs,
    sha256,
    locale: resolved.locale,
  };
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

export function verifyTranslations(absTarget, localeConfig, warnings = [], options = {}) {
  const { base, supported } = toLocaleSpec(localeConfig);
  const supportedSet = new Set(supported.map((l) => l.toLowerCase()));
  const extraPaths = Array.isArray(options.extraPaths) ? options.extraPaths : [];
  const errors = [];

  const isGeneratedRoadmap = (rel) =>
    /^docs\/roadmap(?:\.[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*)?\.md$/.test(rel);

  const checkTranslation = (transAbs, expectedLocale) => {
    const rel = path.relative(absTarget, transAbs).replace(/\\/g, "/");
    if (isGeneratedRoadmap(rel)) return;
    if (expectedLocale && expectedLocale.toLowerCase() === base.toLowerCase()) {
      errors.push(
        `[Redundant Base Translation] ${rel}: derived translation locale '${expectedLocale}' matches base locale '${base}'`
      );
      return;
    }
    if (expectedLocale && !supportedSet.has(expectedLocale.toLowerCase())) {
      warnings.push(
        `[Unsupported Translation Locale] ${rel}: locale '${expectedLocale}' is not listed in locale.supported`
      );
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

  // Persistent docs: docs/domain, docs/testing, openspec/specs, plus optional extraPaths
  const persistentBaseDocs = [];
  const seenFiles = new Set();
  const seenTranslations = new Set();
  const classifyPersistentFile = (file) => {
    const resolved = path.resolve(file);
    if (!resolved.endsWith(".md")) return;
    const rel = path.relative(absTarget, resolved).replace(/\\/g, "/");
    if (isGeneratedRoadmap(rel) || rel.startsWith("openspec/changes/archive/")) return;
    const m = rel.match(/\.([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*)\.md$/);
    if (m) {
      if (seenTranslations.has(resolved)) return;
      seenTranslations.add(resolved);
      checkTranslation(resolved, m[1]);
    } else {
      if (seenFiles.has(resolved)) return;
      seenFiles.add(resolved);
      persistentBaseDocs.push(resolved);
    }
  };

  for (const sub of ["docs/domain", "docs/testing", "openspec/specs"]) {
    for (const file of listMarkdownFiles(path.join(absTarget, sub))) {
      classifyPersistentFile(file);
    }
  }
  for (const entry of extraPaths) {
    const target = path.resolve(absTarget, entry);
    if (!fs.existsSync(target)) {
      errors.push(`[Missing Verification Doc Path] ${entry}`);
      continue;
    }
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const file of listMarkdownFiles(target)) {
        classifyPersistentFile(file);
      }
    } else if (stat.isFile()) {
      classifyPersistentFile(target);
      // Also check existing sibling translations for explicitly listed base doc files
      const dir = path.dirname(target);
      const baseName = path.basename(target, ".md");
      for (const loc of supported) {
        if (!loc || loc.toLowerCase() === base.toLowerCase()) continue;
        const sib = path.join(dir, `${baseName}.${loc}.md`);
        if (fs.existsSync(sib)) {
          classifyPersistentFile(sib);
        }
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

export function verifyUiCatalogs(absTarget, localeConfig, warnings = []) {
  const { base, supported } = toLocaleSpec(localeConfig);
  const supportedSet = new Set(supported.map((l) => l.toLowerCase()));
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
      const derivedEntries = [...localeFiles.entries()].filter(
        ([locKey]) => locKey !== base.toLowerCase()
      );

      for (const [locKey, { locale, filePath }] of derivedEntries) {
        const locKeys = extractCatalogKeys(fs.readFileSync(filePath, "utf8"));
        const relFile = path.relative(absTarget, filePath).replace(/\\/g, "/");
        if (!supportedSet.has(locKey)) {
          warnings.push(
            `[Unsupported Translation Locale] ${relFile}: locale '${locale}' is not listed in locale.supported`
          );
        }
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

      if (derivedEntries.length > 0) {
        const lockPath = path.join(i18nDir, CATALOG_LOCK_FILENAME);
        const relLock = path.relative(absTarget, lockPath).replace(/\\/g, "/");
        const baseFilename = path.basename(baseEntry.filePath);
        const baseSha256 = computeFileSha256(baseEntry.filePath);

        if (!fs.existsSync(lockPath)) {
          for (const [, { filePath }] of derivedEntries) {
            const relFile = path.relative(absTarget, filePath).replace(/\\/g, "/");
            errors.push(
              `[Missing Catalog Hash] ${relFile}: missing hash entry in ${relLock} (run 'ai-ddd i18n stamp ${relFile}')`
            );
          }
        } else {
          let lockObj = null;
          let lockErr = null;
          try {
            const parsed = JSON.parse(fs.readFileSync(lockPath, "utf8"));
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
              lockErr = "expected a JSON object";
            } else {
              lockObj = parsed;
            }
          } catch (e) {
            lockErr = e.message;
          }

          if (lockErr) {
            errors.push(`[Invalid Catalog Lock] ${relLock}: ${lockErr}`);
          } else {
            const lockKeyMap = new Map(
              Object.keys(lockObj).map((k) => [k.toLowerCase(), k])
            );
            for (const [locKey, { locale, filePath }] of derivedEntries) {
              const relFile = path.relative(absTarget, filePath).replace(/\\/g, "/");
              const entryKey = Object.prototype.hasOwnProperty.call(lockObj, locale)
                ? locale
                : lockKeyMap.get(locKey);
              const entry = entryKey ? lockObj[entryKey] : undefined;
              if (
                !entry ||
                typeof entry !== "object" ||
                typeof entry.source !== "string" ||
                typeof entry.sha256 !== "string"
              ) {
                errors.push(
                  `[Missing Catalog Hash] ${relFile}: missing hash entry for '${locale}' in ${relLock}`
                );
                continue;
              }
              if (path.resolve(i18nDir, entry.source) !== path.resolve(baseEntry.filePath)) {
                errors.push(
                  `[Catalog Hash Source Mismatch] ${relFile}: lock source '${entry.source}' does not match base '${baseFilename}'`
                );
                continue;
              }
              if (entry.sha256.toLowerCase() !== baseSha256) {
                errors.push(
                  `[Stale Catalog Translation] ${relFile}: base '${entry.source}' changed (expected ${entry.sha256.slice(0, 8)}, actual ${baseSha256.slice(0, 8)})`
                );
              }
            }
          }
        }
      }
    }
  }

  return errors;
}
