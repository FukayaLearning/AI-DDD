import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export const CONFIG_FILENAME = "ai-ddd.config.json";
export const DEFAULT_MAX_FILES_PER_DIR = 15;
export const VALID_DISTRIBUTIONS = new Set(["docker", "binary", "library"]);
export const DEFAULT_BASE_BRANCH = "master";
export const VALID_MERGE_METHODS = new Set(["merge", "squash", "rebase"]);
export const DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT =
  "<summary> (ISS-<NNNN>-<TYPE>, Change: <change>)";
export const DEFAULT_BRANCH_STRATEGY = "gitflow";
export const DEFAULT_INTEGRATION_BRANCH = "develop";
export const DEFAULT_BATCH_BRANCH_PATTERNS = ["epic/*", "release/*"];
export const DEFAULT_FINAL_REVIEW_UNIT = "release";
export const DEFAULT_FOLLOWUP_MERGE_POLICY = {
  HITL: "human",
  HOTL: "human",
  HOOTL: "auto",
};
export const DEFAULT_HOOTL_MERGE_POLICY = {
  enabled: false,
  requireStrictCi: true,
  auditLogPath: "docs/loops/audit.jsonl",
};
export const DEFAULT_LOOP_CONFIG = {
  budgets: {
    maxChanges: 20,
    maxIterations: 50,
    maxRetriesPerChange: 3,
  },
  killSwitchFile: ".ai-ddd/loop-pause",
  killSwitchEnv: "AI_DDD_LOOP_PAUSE",
};

const LOCALE_SAFE_CHARS_RE = /^[A-Za-z0-9-]+$/;

export function normalizeBaseBranch(branch) {
  if (branch === undefined || branch === null) return DEFAULT_BASE_BRANCH;
  if (typeof branch !== "string") {
    throw new Error(`Invalid base branch '${branch}': expected a non-empty Git branch name`);
  }
  const trimmed = branch.trim();
  if (
    trimmed === "" ||
    trimmed.startsWith("/") ||
    trimmed.endsWith("/") ||
    trimmed.startsWith(".") ||
    trimmed.endsWith(".") ||
    trimmed.endsWith(".lock") ||
    trimmed.includes("..") ||
    trimmed.includes("@{") ||
    /[\s~^:?*[\\]/.test(trimmed) ||
    /[\x00-\x1f\x7f]/.test(trimmed)
  ) {
    throw new Error(`Invalid base branch '${branch}': not a valid Git branch name`);
  }
  return trimmed;
}

export function detectGitDefaultBranch(targetDir = ".") {
  const absDir = path.resolve(targetDir);
  try {
    const ref = execFileSync(
      "git",
      ["-C", absDir, "symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    ).trim();
    if (ref.startsWith("origin/")) {
      return normalizeBaseBranch(ref.slice("origin/".length));
    }
  } catch {
    // Fall through to current branch lookup.
  }
  try {
    const branch = execFileSync(
      "git",
      ["-C", absDir, "symbolic-ref", "--quiet", "--short", "HEAD"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    ).trim();
    if (branch && branch !== "HEAD") {
      return normalizeBaseBranch(branch);
    }
  } catch {
    // Not a Git repository or detached HEAD.
  }
  return DEFAULT_BASE_BRANCH;
}

export function formatMergeCommitSubject({ summary, issueId = "", change = "" } = {}) {
  const base = String(summary || "").trim();
  const meta = [];
  if (String(issueId || "").trim()) meta.push(String(issueId).trim());
  if (String(change || "").trim()) meta.push(`Change: ${String(change).trim()}`);
  if (meta.length === 0) return base;
  return base ? `${base} (${meta.join(", ")})` : `(${meta.join(", ")})`;
}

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
  baseBranch = DEFAULT_BASE_BRANCH,
  mergeMethod = "merge",
  mergeCommitSubjectFormat = DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT,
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
  const resolvedBaseBranch = normalizeBaseBranch(baseBranch);
  if (!VALID_MERGE_METHODS.has(mergeMethod)) {
    throw new Error(
      `Invalid 'git.mergeMethod': '${mergeMethod}' (expected 'merge', 'squash', or 'rebase')`
    );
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
    git: {
      baseBranch: resolvedBaseBranch,
      mergeMethod,
      mergeCommitSubjectFormat: String(mergeCommitSubjectFormat || DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT),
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
    let git = {
      baseBranch: DEFAULT_BASE_BRANCH,
      mergeMethod: "merge",
      mergeCommitSubjectFormat: DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT,
      branchStrategy: DEFAULT_BRANCH_STRATEGY,
      integrationBranch: DEFAULT_INTEGRATION_BRANCH,
      batchBranchPatterns: [...DEFAULT_BATCH_BRANCH_PATTERNS],
      finalReviewUnit: DEFAULT_FINAL_REVIEW_UNIT,
      postMergeFollowupMerge: { ...DEFAULT_FOLLOWUP_MERGE_POLICY },
      hootlMergePolicy: { ...DEFAULT_HOOTL_MERGE_POLICY },
    };
    if (raw.git !== undefined) {
      if (typeof raw.git !== "object" || raw.git === null || Array.isArray(raw.git)) {
        throw new Error("Invalid 'git' configuration: expected an object");
      }
      const baseBranch =
        raw.git.baseBranch !== undefined
          ? normalizeBaseBranch(raw.git.baseBranch)
          : DEFAULT_BASE_BRANCH;
      const mergeMethod = raw.git.mergeMethod ?? "merge";
      if (typeof mergeMethod !== "string" || !VALID_MERGE_METHODS.has(mergeMethod)) {
        throw new Error(
          `Invalid 'git.mergeMethod': '${mergeMethod}' (expected 'merge', 'squash', or 'rebase')`
        );
      }
      const mergeCommitSubjectFormat =
        raw.git.mergeCommitSubjectFormat !== undefined
          ? String(raw.git.mergeCommitSubjectFormat)
          : DEFAULT_MERGE_COMMIT_SUBJECT_FORMAT;
      const branchStrategy = raw.git.branchStrategy ?? DEFAULT_BRANCH_STRATEGY;
      if (typeof branchStrategy !== "string" || branchStrategy.trim() === "") {
        throw new Error(`Invalid 'git.branchStrategy': '${branchStrategy}'`);
      }
      const integrationBranch =
        raw.git.integrationBranch !== undefined
          ? normalizeBaseBranch(raw.git.integrationBranch)
          : DEFAULT_INTEGRATION_BRANCH;
      let batchBranchPatterns = [...DEFAULT_BATCH_BRANCH_PATTERNS];
      if (raw.git.batchBranchPatterns !== undefined) {
        if (!Array.isArray(raw.git.batchBranchPatterns)) {
          throw new Error("Invalid 'git.batchBranchPatterns': expected an array of strings");
        }
        batchBranchPatterns = raw.git.batchBranchPatterns.map((p) => {
          if (typeof p !== "string" || p.trim() === "") {
            throw new Error(`Invalid 'git.batchBranchPatterns' entry '${p}'`);
          }
          return p.trim();
        });
      }
      const finalReviewUnit = raw.git.finalReviewUnit ?? DEFAULT_FINAL_REVIEW_UNIT;
      let postMergeFollowupMerge = { ...DEFAULT_FOLLOWUP_MERGE_POLICY };
      if (raw.git.postMergeFollowupMerge !== undefined) {
        if (
          typeof raw.git.postMergeFollowupMerge !== "object" ||
          raw.git.postMergeFollowupMerge === null ||
          Array.isArray(raw.git.postMergeFollowupMerge)
        ) {
          throw new Error("Invalid 'git.postMergeFollowupMerge': expected an object");
        }
        for (const mode of ["HITL", "HOTL", "HOOTL"]) {
          if (raw.git.postMergeFollowupMerge[mode] !== undefined) {
            const val = raw.git.postMergeFollowupMerge[mode];
            if (val !== "human" && val !== "auto") {
              throw new Error(
                `Invalid 'git.postMergeFollowupMerge.${mode}': '${val}' (expected 'human' or 'auto')`
              );
            }
            postMergeFollowupMerge[mode] = val;
          }
        }
      }
      let hootlMergePolicy = { ...DEFAULT_HOOTL_MERGE_POLICY };
      if (raw.git.hootlMergePolicy !== undefined) {
        if (
          typeof raw.git.hootlMergePolicy !== "object" ||
          raw.git.hootlMergePolicy === null ||
          Array.isArray(raw.git.hootlMergePolicy)
        ) {
          throw new Error("Invalid 'git.hootlMergePolicy': expected an object");
        }
        hootlMergePolicy = {
          enabled: Boolean(raw.git.hootlMergePolicy.enabled ?? false),
          requireStrictCi: raw.git.hootlMergePolicy.requireStrictCi !== false,
          auditLogPath: String(
            raw.git.hootlMergePolicy.auditLogPath || DEFAULT_HOOTL_MERGE_POLICY.auditLogPath
          ),
        };
      }
      git = {
        ...raw.git,
        baseBranch,
        mergeMethod,
        mergeCommitSubjectFormat,
        branchStrategy,
        integrationBranch,
        batchBranchPatterns,
        finalReviewUnit,
        postMergeFollowupMerge,
        hootlMergePolicy,
      };
    }
    let loop = {
      budgets: { ...DEFAULT_LOOP_CONFIG.budgets },
      killSwitchFile: DEFAULT_LOOP_CONFIG.killSwitchFile,
      killSwitchEnv: DEFAULT_LOOP_CONFIG.killSwitchEnv,
    };
    if (raw.loop !== undefined) {
      if (typeof raw.loop !== "object" || raw.loop === null || Array.isArray(raw.loop)) {
        throw new Error("Invalid 'loop' configuration: expected an object");
      }
      const budgets = { ...DEFAULT_LOOP_CONFIG.budgets };
      if (raw.loop.budgets !== undefined) {
        if (
          typeof raw.loop.budgets !== "object" ||
          raw.loop.budgets === null ||
          Array.isArray(raw.loop.budgets)
        ) {
          throw new Error("Invalid 'loop.budgets': expected an object");
        }
        for (const key of ["maxChanges", "maxIterations", "maxRetriesPerChange"]) {
          if (raw.loop.budgets[key] !== undefined) {
            const val = raw.loop.budgets[key];
            if (typeof val !== "number" || !Number.isInteger(val) || val < 1) {
              throw new Error(
                `Invalid 'loop.budgets.${key}': '${val}' (expected a positive integer)`
              );
            }
            budgets[key] = val;
          }
        }
      }
      const killSwitchFile =
        raw.loop.killSwitchFile !== undefined
          ? String(raw.loop.killSwitchFile).trim()
          : DEFAULT_LOOP_CONFIG.killSwitchFile;
      if (!killSwitchFile) {
        throw new Error("Invalid 'loop.killSwitchFile': expected a non-empty string");
      }
      const killSwitchEnv =
        raw.loop.killSwitchEnv !== undefined
          ? String(raw.loop.killSwitchEnv).trim()
          : DEFAULT_LOOP_CONFIG.killSwitchEnv;
      if (!killSwitchEnv) {
        throw new Error("Invalid 'loop.killSwitchEnv': expected a non-empty string");
      }
      loop = { budgets, killSwitchFile, killSwitchEnv };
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
        git,
        loop,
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
