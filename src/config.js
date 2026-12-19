import fs from "node:fs";
import path from "node:path";

export const CONFIG_FILENAME = "ai-ddd.config.json";
export const DEFAULT_MAX_FILES_PER_DIR = 15;

const BCP47_REGEX =
  /^[a-zA-Z]{2,3}(?:-[a-zA-Z]{4})?(?:-(?:[a-zA-Z]{2}|\d{3}))?(?:-[a-zA-Z0-9]{5,8}|-\d[a-zA-Z0-9]{3})*$/;

export function isValidLocale(locale) {
  if (typeof locale !== "string" || !BCP47_REGEX.test(locale)) {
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
  schemaVersion = 2,
  maxFilesPerDirectory = DEFAULT_MAX_FILES_PER_DIR,
}) {
  const locale = normalizeLocaleConfig(
    baseLocale !== undefined || supportedLocales !== undefined
      ? { baseLocale, supportedLocales }
      : userLocale !== undefined
        ? { legacyLocale: userLocale }
        : {}
  );
  return {
    schemaVersion,
    context: {
      name: contextName,
      code: deriveContextCode(contextName, contextCode),
    },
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
}

export function loadProjectConfig(targetDir) {
  const cfgPath = path.join(path.resolve(targetDir), CONFIG_FILENAME);
  if (!fs.existsSync(cfgPath)) {
    return { exists: false, path: cfgPath, config: null, error: null };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    let locale;
    if (raw.locale && (raw.locale.base !== undefined || Array.isArray(raw.locale.supported))) {
      locale = normalizeLocaleConfig({
        baseLocale: raw.locale.base !== undefined ? raw.locale.base : "en",
        supportedLocales: raw.locale.supported ?? [],
      });
    } else {
      // Legacy { master, user } fallback conversion
      const base = normalizeLocale(raw.locale?.master || "en");
      const user = normalizeLocale(raw.locale?.user || base);
      locale = {
        base,
        supported: user.toLowerCase() === base.toLowerCase() ? [] : [user],
      };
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
        locale,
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
