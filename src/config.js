import fs from "node:fs";
import path from "node:path";

export const CONFIG_FILENAME = "ai-ddd.config.json";
export const DEFAULT_MAX_FILES_PER_DIR = 15;
export const VALID_DISTRIBUTIONS = new Set(["docker", "binary", "library"]);

const LOCALE_SAFE_CHARS_RE = /^[A-Za-z0-9-]+$/;

export function isValidLocale(locale) {
  if (typeof locale !== "string" || locale.length === 0 || !LOCALE_SAFE_CHARS_RE.test(locale)) {
    return false;
  }
  try {
    const canonical = Intl.getCanonicalLocales(locale);
    return canonical.length === 1;
  } catch {
    return false;
  }
}

export function normalizeLocale(locale) {
  if (locale === undefined || locale === null) return "en";
  if (typeof locale !== "string" || locale.trim() === "") {
    throw new Error(`Invalid BCP 47 locale tag '${locale}'`);
  }
  const trimmed = locale.trim();
  if (!isValidLocale(trimmed)) {
    throw new Error(`Invalid BCP 47 locale tag '${locale}'`);
  }
  return Intl.getCanonicalLocales(trimmed)[0];
}

export function parseSupportedLocales(input, baseLocale = "en") {
  const base = normalizeLocale(baseLocale === undefined ? "en" : baseLocale);
  if (input === undefined || input === null || input === "") {
    return [];
  }
  const rawItems = Array.isArray(input) ? input : String(input).split(",");
  if (rawItems.length === 1 && String(rawItems[0]).trim() === "") {
    return [];
  }

  const seen = new Set();
  const result = [];
  for (const rawItem of rawItems) {
    const trimmed = String(rawItem).trim();
    if (trimmed === "") {
      throw new Error(`Invalid empty entry in supported locales list '${input}'`);
    }
    const loc = normalizeLocale(trimmed);
    const key = loc.toLowerCase();
    if (key === base.toLowerCase()) {
      throw new Error(`Supported locale '${loc}' cannot match base locale '${base}'`);
    }
    if (!seen.has(key)) {
      seen.add(key);
      result.push(loc);
    }
  }
  return result;
}

export function normalizeLocaleConfig({ baseLocale, supportedLocales, legacyLocale } = {}) {
  if (
    legacyLocale !== undefined &&
    (baseLocale !== undefined || supportedLocales !== undefined)
  ) {
    throw new Error("Cannot combine --locale with --base-locale or --supported-locales");
  }
  if (legacyLocale !== undefined) {
    if (typeof legacyLocale !== "string" || legacyLocale.trim() === "") {
      throw new Error(`Invalid BCP 47 locale tag '${legacyLocale}'`);
    }
    const norm = normalizeLocale(legacyLocale.trim());
    return {
      base: "en",
      supported: norm.toLowerCase() === "en" ? [] : [norm],
    };
  }
  if (baseLocale !== undefined && (typeof baseLocale !== "string" || baseLocale.trim() === "")) {
    throw new Error(`Invalid BCP 47 locale tag '${baseLocale}'`);
  }
  const base = normalizeLocale(baseLocale === undefined ? "en" : baseLocale.trim());
  const supported = parseSupportedLocales(supportedLocales, base);
  return { base, supported };
}

export function deriveContextCode(contextName, explicitCode) {
  if (explicitCode) {
    const clean = explicitCode.trim().toUpperCase();
    if (!/^[A-Z]{2,5}$/.test(clean)) {
      throw new Error(`Invalid --context-code '${explicitCode}'. Expected 2-5 uppercase letters.`);
    }
    return clean;
  }
  const letters = (contextName || "").replace(/[^a-zA-Z]/g, "").toUpperCase();
  const base = letters.slice(0, 3);
  return base.length >= 2 ? base : (base + "CTX").slice(0, 3);
}

export function buildProjectConfig({
  contextName,
  contextCode,
  baseLocale,
  supportedLocales,
  userLocale,
  distribution,
  schemaVersion = 2,
  maxFilesPerDirectory = DEFAULT_MAX_FILES_PER_DIR,
}) {
  if (distribution !== undefined && distribution !== null) {
    if (typeof distribution !== "string" || !VALID_DISTRIBUTIONS.has(distribution)) {
      throw new Error(
        `Unsupported distribution '${distribution}'. Expected: docker, binary, library`
      );
    }
  }
  const locale = normalizeLocaleConfig(
    baseLocale !== undefined || supportedLocales !== undefined
      ? { baseLocale, supportedLocales }
      : userLocale !== undefined
        ? { legacyLocale: userLocale }
        : {}
  );
  const config = {
    schemaVersion,
    context: {
      name: contextName,
      code: deriveContextCode(contextName, contextCode),
    },
    ...(distribution !== undefined && distribution !== null ? { distribution } : {}),
    locale,
    structure: {
      maxFilesPerDirectory,
    },
    coverage: {
      configFile: "c1-coverage.config.json",
    },
    modelIntegrity: {
      enabled: true,
      rules: {
        encapsulation: true,
        eventLifecycle: true,
        ubiquitousLanguage: true,
      },
    },
    traceability: {
      scenarioUseCase: true,
    },
  };
  return config;
}

export function loadProjectConfig(targetDir) {
  const cfgPath = path.join(path.resolve(targetDir), CONFIG_FILENAME);
  if (!fs.existsSync(cfgPath)) {
    return { exists: false, path: cfgPath, config: null, error: null };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    let locale;
    if (raw.locale === undefined) {
      locale = { base: "en", supported: [] };
    } else if (
      typeof raw.locale !== "object" ||
      raw.locale === null ||
      Array.isArray(raw.locale)
    ) {
      throw new Error("Invalid 'locale' configuration: expected an object");
    } else {
      const hasNew = hasOwn(raw.locale, "base") || hasOwn(raw.locale, "supported");
      const hasLegacy = hasOwn(raw.locale, "master") || hasOwn(raw.locale, "user");
      if (hasNew && hasLegacy) {
        throw new Error(
          "Invalid 'locale' configuration: cannot mix base/supported with legacy master/user fields"
        );
      }
      if (hasNew) {
        for (const key of Object.keys(raw.locale)) {
          if (key !== "base" && key !== "supported") {
            throw new Error(`Invalid 'locale' field '${key}'`);
          }
        }
        if (hasOwn(raw.locale, "supported")) {
          if (!Array.isArray(raw.locale.supported)) {
            throw new Error(
              "Invalid 'locale.supported': expected an array of BCP 47 locale tags"
            );
          }
          for (const item of raw.locale.supported) {
            if (typeof item !== "string") {
              throw new Error(`Invalid 'locale.supported' entry '${item}': expected a string`);
            }
          }
        }
        locale = normalizeLocaleConfig({
          baseLocale: hasOwn(raw.locale, "base") ? raw.locale.base : "en",
          supportedLocales: raw.locale.supported ?? [],
        });
      } else if (hasLegacy) {
        for (const key of Object.keys(raw.locale)) {
          if (key !== "master" && key !== "user") {
            throw new Error(`Invalid 'locale' field '${key}'`);
          }
        }
        const masterVal = hasOwn(raw.locale, "master") ? raw.locale.master : "en";
        if (typeof masterVal !== "string" || masterVal.trim() === "") {
          throw new Error(`Invalid BCP 47 locale tag '${masterVal}'`);
        }
        const base = normalizeLocale(masterVal);
        const userVal = hasOwn(raw.locale, "user") ? raw.locale.user : base;
        if (typeof userVal !== "string" || userVal.trim() === "") {
          throw new Error(`Invalid BCP 47 locale tag '${userVal}'`);
        }
        const user = normalizeLocale(userVal);
        locale = {
          base,
          supported: user.toLowerCase() === base.toLowerCase() ? [] : [user],
        };
      } else {
        throw new Error(
          "Invalid 'locale' configuration: expected { base, supported } or legacy { master, user }"
        );
      }
    }
    let verification = { profile: "ddd", docs: [] };
    if (raw.verification !== undefined) {
      if (
        typeof raw.verification !== "object" ||
        raw.verification === null ||
        Array.isArray(raw.verification)
      ) {
        throw new Error("Invalid 'verification' configuration: expected an object");
      }
      const profile = raw.verification.profile ?? "ddd";
      if (profile !== "ddd" && profile !== "docs") {
        throw new Error(
          `Invalid 'verification.profile': '${profile}' (expected 'ddd' or 'docs')`
        );
      }
      const absTarget = path.resolve(targetDir);
      let docs = [];
      if (raw.verification.docs !== undefined) {
        if (!Array.isArray(raw.verification.docs)) {
          throw new Error(
            "Invalid 'verification.docs': expected an array of repository-relative paths"
          );
        }
        for (const item of raw.verification.docs) {
          if (typeof item !== "string" || item.trim() === "") {
            throw new Error(
              `[Invalid Verification Doc Path] '${item}': expected a non-empty repository-relative path`
            );
          }
          const trimmed = item.trim();
          const posixNormalized = trimmed.replace(/\\/g, "/");
          if (
            path.isAbsolute(trimmed) ||
            path.posix.isAbsolute(posixNormalized) ||
            /^[a-zA-Z]:/.test(posixNormalized)
          ) {
            throw new Error(
              `[Invalid Verification Doc Path] '${trimmed}': absolute paths are not allowed`
            );
          }
          const resolved = path.resolve(absTarget, posixNormalized);
          const rel = path.relative(absTarget, resolved);
          if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) {
            throw new Error(
              `[Invalid Verification Doc Path] '${trimmed}': path must stay within the repository root`
            );
          }
          docs.push(rel.replace(/\\/g, "/"));
        }
      }
      verification = { profile, docs };
    }
    let specLeakage = { enabled: true, allowlist: [], denylist: [] };
    if (raw.specLeakage !== undefined) {
      if (
        typeof raw.specLeakage !== "object" ||
        raw.specLeakage === null ||
        Array.isArray(raw.specLeakage)
      ) {
        throw new Error("Invalid 'specLeakage' configuration: expected an object");
      }
      if (hasOwn(raw.specLeakage, "enabled") && typeof raw.specLeakage.enabled !== "boolean") {
        throw new Error("Invalid 'specLeakage.enabled': expected a boolean");
      }
      const parseTermList = (field) => {
        if (!hasOwn(raw.specLeakage, field)) return [];
        const val = raw.specLeakage[field];
        if (!Array.isArray(val)) {
          throw new Error(`Invalid 'specLeakage.${field}': expected an array of strings`);
        }
        for (const item of val) {
          if (typeof item !== "string") {
            throw new Error(`Invalid 'specLeakage.${field}' entry '${item}': expected a string`);
          }
        }
        return [...val];
      };
      specLeakage = {
        enabled: hasOwn(raw.specLeakage, "enabled") ? raw.specLeakage.enabled : true,
        allowlist: parseTermList("allowlist"),
        denylist: parseTermList("denylist"),
      };
    }
    let distribution = null;
    const rawDist = hasOwn(raw, "distribution")
      ? raw.distribution
      : raw.project?.distribution;
    if (rawDist !== undefined && rawDist !== null) {
      if (typeof rawDist !== "string" || !VALID_DISTRIBUTIONS.has(rawDist)) {
        throw new Error(
          `Invalid 'distribution': '${rawDist}' (expected 'docker', 'binary', or 'library')`
        );
      }
      distribution = rawDist;
    }
    return {
      exists: true,
      path: cfgPath,
      config: {
        schemaVersion: Number(raw.schemaVersion ?? 1),
        context: {
          name: raw.context?.name || "",
          code: raw.context?.code || "",
        },
        distribution,
        locale,
        verification,
        structure: {
          maxFilesPerDirectory: Number(
            raw.structure?.maxFilesPerDirectory ?? DEFAULT_MAX_FILES_PER_DIR
          ),
        },
        coverage: {
          configFile: raw.coverage?.configFile || "c1-coverage.config.json",
        },
        modelIntegrity: {
          enabled: raw.modelIntegrity?.enabled !== false,
          rules: {
            encapsulation: raw.modelIntegrity?.rules?.encapsulation !== false,
            eventLifecycle: raw.modelIntegrity?.rules?.eventLifecycle !== false,
            ubiquitousLanguage: raw.modelIntegrity?.rules?.ubiquitousLanguage !== false,
          },
        },
        specLeakage,
        traceability: {
          scenarioUseCase: raw.traceability?.scenarioUseCase !== false,
        },
      },
      error: null,
    };
  } catch (err) {
    return { exists: true, path: cfgPath, config: null, error: err.message };
  }
}
