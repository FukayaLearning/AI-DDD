import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { initProject, installSchema } from "./installer.js";
import {
  deriveContextCode,
  detectGitDefaultBranch,
  loadProjectConfig,
  normalizeBaseBranch,
  normalizeLocale,
  normalizeLocaleConfig,
  parseSupportedLocales,
} from "./config.js";
import { stampTranslationFile } from "./i18n.js";
import { analyzeTraceability, writeTraceabilityMatrix } from "./tracer.js";
import { verifyProject } from "./verifier.js";
import { generateEvidenceIndex, verifyEvidence } from "./evidence.js";
import {
  buildIssueFlowReport,
  checkRoadmap,
  checkSubIssueCreation,
  loadIssueFiles,
  writeRoadmap,
} from "./roadmap.js";
import { closeMergedPr } from "./post-merge.js";
import { verifyGlossary } from "./glossary.js";
import { formatDoctorReport, inspectToolchains } from "./doctor.js";
import {
  analyzePrScope,
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_LINES,
  extractBatchMetadataFromPrBody,
  extractExceptionReasonFromPrBody,
} from "./pr-scope.js";
import {
  checkLoopRuns,
  evaluateLoopGuard,
  generateLoopReport,
  initLoopRun,
  planRollback,
  recordCheckpoint,
  recordReviewCycle,
  setKillSwitch,
} from "./loop.js";
import { resolveProvisionalTodo } from "./provisional.js";
import {
  checkReviews,
  consolidateReviewFindings,
  generateReviewGuide,
  recordReviewFinding,
  setPerspectiveProgress,
  updateFindingResolution,
} from "./reviews.js";

const VALID_LANGS = new Set(["typescript", "python", "go", "rust"]);
const VALID_DISTS = new Set(["docker", "binary", "library"]);

function printHelp() {
  console.log(`ai-ddd - OpenSpec x DDD Project Initializer & Governance Verifier

Usage:
  ai-ddd init [options]             Initialize a repository with ddd-driven OpenSpec + clean 4-layer DDD skeleton
  ai-ddd verify [options]           Verify layer dependencies, structure, i18n, test specs, and drivers/
  ai-ddd trace [options]            Generate traceability matrix and optionally verify coverage gaps
  ai-ddd roadmap [options]          Generate or verify the issue roadmap from docs/issues/
  ai-ddd glossary [options]         Verify glossary term IDs, translation freshness, and relative links
  ai-ddd evidence [options]         Verify evidence for completed [verify] tasks in active OpenSpec changes
  ai-ddd doctor [options]           Inspect local verification toolchains and versions
  ai-ddd pr-scope [options]         Verify PR scope (1 PR = 1 change) and size thresholds using git diff
  ai-ddd loop <subcommand> [opts]   Manage HITL/HOTL/HOOTL loop state, checkpoints, and reports
  ai-ddd i18n stamp [options] <file> Stamp a translation doc or Web UI catalog with its base SHA-256 hash
  ai-ddd install-schema [options]   Deploy or update the ddd-driven OpenSpec schema

Options for 'init':
  --target <dir>            Target repository path (default: .)
  --name <project-name>     Project name (default: directory basename)
  --context <name>          Single Bounded Context name in kebab-case
  --context-code <code>     Short 2-5 letter prefix for REQ/SCN/UT/IT IDs
  --lang <language>         typescript | python | go | rust
  --dist <distribution>     docker | binary | library
  --base-branch <name>      Base Git branch (default: detected or master)
  --base-locale <bcp47>     Required base language (BCP 47 tag, default: en)
  --supported-locales <csv> Optional comma-separated supported languages (e.g. ja,fr)
  --locale <bcp47>          Legacy alias for --base-locale en --supported-locales <bcp47>
  --tools <list>            AI tools CSV (default: antigravity,claude,hermes,github-copilot)
  --global-schema           Also install ddd-driven schema to XDG user OpenSpec schemas dir
  --yes, -y                 Non-interactive mode (use defaults for omitted flags)

Options for 'verify':
  --target <dir>            Target repository path (default: .)
  --profile <ddd|docs>      Override verification profile (ddd | docs)
  --json                    Print JSON output

Options for 'trace':
  --target <dir>            Target repository path (default: .)
  --check                   Fail with exit code 1 if any traceability gap or orphan exists
  --format <markdown|json>  Output format (default: markdown written to docs/traceability/matrix.md)
  --include-changes         Also include active openspec/changes/*/specs/ in analysis

Options for 'roadmap':
  --target <dir>            Target repository path (default: .)
  --write                   Generate docs/roadmap.md and docs/roadmap.ja.md from docs/issues/
  --close                   Archive merged PR changes, mark issues done, re-stamp translations, and refresh roadmap
  --changed-files <file>    Newline-separated list of files changed by the merged PR (used with --close)
  --pr-title <text>         Merged PR title for fallback issue detection (used with --close)
  --pr-body-file <file>     Merged PR body file for fallback issue detection (used with --close)
  --date <YYYY-MM-DD>       Archive date prefix override (default: UTC today, used with --close)
  --dry-run                 Report planned --close actions without mutating files
  --check                   Fail with exit code 1 if the roadmap is inconsistent (default)
  --base <ref>              Also fail if the current branch does not contain <ref> (Git only)
  --json                    Print JSON output

Options for 'evidence':
  --target <dir>            Target repository path (default: .)
  --change <name>           Check only the named active change (default: all active changes)
  --check                   Fail with exit code 1 when evidence is missing (default behavior)
  --json                    Print JSON output

Options for 'glossary':
  --target <dir>            Target repository path (default: .)
  --check                   Fail with exit code 1 when the glossary is inconsistent (default)
  --json                    Print JSON output

Options for 'doctor':
  --target <dir>            Target repository path (default: .)
  --dist <mode>             docker | binary | library (marks docker required when 'docker')
  --require-all             Fail with exit code 1 when any required toolchain is missing
  --json                    Print JSON output

Options for 'pr-scope':
  --target <dir>            Target repository path (default: .)
  --base <ref>              Base git ref for diff comparison (default: origin/<git.baseBranch>)
  --head <branch>           Head branch name for batch/follow-up exemption checks
  --batch-label             Indicate explicit batch PR label (loop:batch / batch:hotl)
  --max-files <n>           Warning threshold for changed files (default: ${DEFAULT_MAX_FILES})
  --max-lines <n>           Warning threshold for total changed lines (default: ${DEFAULT_MAX_LINES})
  --allow-multiple          Allow multiple changes when --exception-reason is also supplied
  --exception-reason <text> Documented reason for a review:exception multi-change PR
  --pr-body-file <file>     Read exception reason and Mode:/Review-Unit: markers from a PR body file
  --json                    Print JSON output

Options for 'loop':
  init                      Initialize docs/loops/<run-id>/state.json (--run-id, --mode, --unit, [--branch], [--base], [--force])
  checkpoint                Record a checkpoint (--run-id, [--change], [--issue], [--status], [--run-status], [--note], [--spec-diff], [--behavior], [--evidence], [--todo], [--risk])
  todo-resolve              Resolve a provisional TODO (--run-id, --todo-id, --resolution <promoted-permanent|retired-fixed>, [--note])
  guard                     Evaluate kill switch, budget, and retry caps (--run-id, [--change], [--json])
  pause / resume            Toggle repository kill switch ([--reason], [--target], [--json])
  review-cycle              Record an AI review/fix cycle (--run-id, --change, [--blocking], [--resolved], [--passed], [--outcome], [--note])
  rollback                  Plan or execute a git revert rollback (--run-id, --commit, [--reason], [--execute], [--json])
  sub-issue-check           Validate AI Sub-Issue creation (--run-id, --parent, --title, [--max-per-parent], [--max-per-loop], [--json])
  report                    Generate docs/loops/<run-id>/report.md (--run-id, [--stdout], [--pr-summary], [--json])
  check                     Validate all loop runs under docs/loops/ ([--target], [--json])

Options for 'install-schema':
  --target <dir>            Target repository path (default: .)
  --global                  Install into XDG user OpenSpec schemas dir

Options for 'review':
  guide                     Generate docs/reviews/<change>/guide.md (--change, [--base], [--target], [--json]; alias: --write --change)
  finding                   Record a per-finding file (--change, --comment-id, [--scope], [--perspective], [--group], [--github-comment-id], [--reviewer], [--source], [--content], [--status])
  perspective               Update per-perspective progress (--change, --perspective, --status, [--scope], [--reviewer], [--note])
  consolidate               Consolidate findings into RV-<change>-NNN (--change, [--scope], [--force])
  resolve                   Update RV record status/commits (--change, --review-id, [--scope], [--status], [--addressed-by], [--closed-by])
  check                     Verify consolidated review records ([--change], [--target], [--json])
`);
}

function printReviewHelp() {
  console.log(`ai-ddd review - Durable Review Feedback & Human Review Guide Manager

Usage:
  ai-ddd review guide --change <name> [--base <ref>] [--target <dir>] [--json]
  ai-ddd review --write --change <name> [--base <ref>] [--target <dir>] [--json]
  ai-ddd review finding --change <name> --comment-id <id> [--scope <change|persistent>] [--perspective <name>] [--group <key>] [--github-comment-id <id>] [--reviewer <name>] [--source <src>] [--content <text>] [--status <open|in_progress|closed>] [--target <dir>] [--json]
  ai-ddd review perspective --change <name> --perspective <name> --status <pending|in_progress|completed> [--scope <change|persistent>] [--reviewer <name>] [--note <text>] [--target <dir>] [--json]
  ai-ddd review consolidate --change <name> [--scope <change|persistent>] [--force] [--target <dir>] [--json]
  ai-ddd review resolve --change <name> --review-id <RV-...> [--scope <change|persistent>] [--status <open|in_progress|closed>] [--addressed-by <sha>] [--closed-by <ref>] [--target <dir>] [--json]
  ai-ddd review check [--change <name>] [--target <dir>] [--json]
  ai-ddd review --check [--change <name>] [--target <dir>] [--json]
`);
}

function printLoopHelp() {
  console.log(`ai-ddd loop - Deterministic Loop State, Checkpoint & Report Manager

Usage:
  ai-ddd loop init --run-id <id> --mode <HITL|HOTL|HOOTL> --unit <unit> [--branch <name>] [--base <name>] [--force] [--target <dir>] [--json]
  ai-ddd loop checkpoint --run-id <id> [--change <name>] [--issue <ISS-...>] [--status <status>] [--run-status <status>] [--note <text>] [--spec-diff <text>] [--behavior <text>] [--evidence <path>] [--todo "id|summary|configKey|trigger"] [--risk "id|severity|summary|mitigation"] [--target <dir>] [--json]
  ai-ddd loop todo-resolve --run-id <id> --todo-id <tid> --resolution <promoted-permanent|retired-fixed> [--note <text>] [--target <dir>] [--json]
  ai-ddd loop guard --run-id <id> [--change <name>] [--target <dir>] [--json]
  ai-ddd loop pause [--reason <text>] [--target <dir>] [--json]
  ai-ddd loop resume [--target <dir>] [--json]
  ai-ddd loop review-cycle --run-id <id> --change <name> [--reviewer <name>] [--blocking <n>] [--resolved <n>] [--passed] [--outcome <pass|retry>] [--note <text>] [--target <dir>] [--json]
  ai-ddd loop rollback --run-id <id> --commit <sha> [--reason <text>] [--execute] [--target <dir>] [--json]
  ai-ddd loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text> [--max-per-parent <n>] [--max-per-loop <n>] [--target <dir>] [--json]
  ai-ddd loop report --run-id <id> [--stdout] [--pr-summary] [--target <dir>] [--json]
  ai-ddd loop check [--target <dir>] [--json]
  ai-ddd loop --check [--target <dir>] [--json]
`);
}

function parsePipeEntry(raw, fields, flagName) {
  const parts = String(raw || "").split("|");
  if (parts.length < 2 || !parts[0].trim()) {
    throw new Error(
      `Invalid --${flagName} value '${raw}': expected '${fields.join("|")}'`
    );
  }
  const obj = {};
  for (let i = 0; i < fields.length; i++) {
    obj[fields[i]] = (parts[i] ?? "").trim();
  }
  return obj;
}

function parseFlags(args) {
  const flags = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (token === "--help" || token === "-h") {
      flags.help = true;
    } else if (token === "--yes" || token === "-y") {
      flags.yes = true;
    } else if (token === "--global-schema" || token === "--global") {
      flags.globalSchema = true;
    } else if (token === "--json") {
      flags.json = true;
    } else if (token === "--check") {
      flags.check = true;
    } else if (token === "--include-changes") {
      flags.includeChanges = true;
    } else if (token === "--write") {
      flags.write = true;
    } else if (token === "--close") {
      flags.close = true;
    } else if (token === "--dry-run") {
      flags.dryRun = true;
    } else if (token === "--require-all") {
      flags.requireAll = true;
    } else if (token === "--allow-multiple") {
      flags.allowMultiple = true;
    } else if (token === "--batch-label") {
      flags.batchLabel = true;
    } else if (token === "--force") {
      flags.force = true;
    } else if (token === "--stdout") {
      flags.stdout = true;
    } else if (token === "--pr-summary") {
      flags.prSummary = true;
    } else if (token === "--passed") {
      flags.passed = true;
    } else if (token === "--execute") {
      flags.execute = true;
    } else if (token === "--flow") {
      flags.flow = true;
    } else if (token === "--index") {
      flags.index = true;
    } else if (token === "--reproduce") {
      flags.reproduce = true;
    } else if (token.startsWith("--")) {
      const key = token.slice(2);
      const val = args[i + 1];
      if (val === undefined || val.startsWith("--")) {
        throw new Error(`Missing value for flag --${key}`);
      }
      flags[key] = val;
      i++;
    } else {
      flags._.push(token);
    }
  }
  return flags;
}

function toKebabCase(str) {
  return str
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "core-domain";
}

export async function promptLocaleOptions(
  question,
  { baseLocale, supportedLocales, legacyLocale, warn = (msg) => console.error(msg) } = {}
) {
  if (
    legacyLocale !== undefined &&
    (baseLocale !== undefined || supportedLocales !== undefined)
  ) {
    throw new Error("Cannot combine --locale with --base-locale or --supported-locales");
  }
  if (legacyLocale !== undefined) {
    const resolved = normalizeLocaleConfig({ legacyLocale });
    return { baseLocale: resolved.base, supportedLocales: resolved.supported };
  }

  let resolvedBase;
  if (baseLocale !== undefined) {
    resolvedBase = normalizeLocale(baseLocale.trim() === "" ? "" : baseLocale.trim());
  } else {
    while (true) {
      const ans = await question("Base locale (BCP 47, required) (en): ");
      if (ans === null || ans === undefined) {
        throw new Error("Aborted reading base locale (EOF)");
      }
      const trimmed = String(ans).trim();
      const candidate = trimmed === "" ? "en" : trimmed;
      try {
        resolvedBase = normalizeLocale(candidate);
        break;
      } catch (err) {
        warn(`Invalid input: ${err.message}. Please try again.`);
      }
    }
  }

  let resolvedSupported;
  if (supportedLocales !== undefined) {
    resolvedSupported = parseSupportedLocales(supportedLocales, resolvedBase);
  } else {
    while (true) {
      const ans = await question(
        "Supported locales (optional, comma-separated, e.g. ja,fr) (none): "
      );
      if (ans === null || ans === undefined) {
        throw new Error("Aborted reading supported locales (EOF)");
      }
      const trimmed = String(ans).trim();
      const candidate = trimmed === "" || trimmed.toLowerCase() === "none" ? "" : trimmed;
      try {
        resolvedSupported = parseSupportedLocales(candidate, resolvedBase);
        break;
      } catch (err) {
        warn(`Invalid input: ${err.message}. Please try again.`);
      }
    }
  }

  return { baseLocale: resolvedBase, supportedLocales: resolvedSupported };
}

async function promptMissingInitOptions(flags) {
  const targetDir = flags.target || ".";
  const defaultName = path.basename(path.resolve(targetDir)) || "ddd-service";
  const canPrompt = !flags.yes && process.stdin.isTTY && process.stdout.isTTY;

  let projectName = flags.name;
  let contextName = flags.context;
  let contextCode = flags["context-code"];
  let lang = flags.lang;
  let dist = flags.dist;
  let baseBranch = flags["base-branch"];
  let baseLocale = flags["base-locale"];
  let supportedLocales = flags["supported-locales"];
  const legacyLocale = flags.locale;
  let globalSchema = Boolean(flags.globalSchema);

  if (baseBranch !== undefined) {
    baseBranch = normalizeBaseBranch(baseBranch);
  }
  if (
    legacyLocale !== undefined &&
    (baseLocale !== undefined || supportedLocales !== undefined)
  ) {
    throw new Error("Cannot combine --locale with --base-locale or --supported-locales");
  }
  if (legacyLocale !== undefined) {
    normalizeLocaleConfig({ legacyLocale });
  } else if (baseLocale !== undefined) {
    normalizeLocale(baseLocale.trim() === "" ? "" : baseLocale.trim());
  }

  let resolvedLocale;
  const detectedBaseBranch = detectGitDefaultBranch(targetDir);
  if (canPrompt) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!projectName) {
        const ans = await rl.question(`Project name (${defaultName}): `);
        projectName = ans.trim() || defaultName;
      }
      if (!contextName) {
        const defaultCtx = toKebabCase(projectName);
        const ans = await rl.question(`Bounded Context name (${defaultCtx}): `);
        contextName = toKebabCase(ans.trim() || defaultCtx);
      }
      if (!lang) {
        const ans = await rl.question("Language [typescript|python|go|rust] (typescript): ");
        lang = (ans.trim() || "typescript").toLowerCase();
      }
      if (!dist) {
        const ans = await rl.question("Distribution mode [docker|binary|library] (docker): ");
        dist = (ans.trim() || "docker").toLowerCase();
      }
      if (!baseBranch) {
        const ans = await rl.question(`Base branch (${detectedBaseBranch}): `);
        baseBranch = normalizeBaseBranch(ans.trim() || detectedBaseBranch);
      }
      const prompted = await promptLocaleOptions((q) => rl.question(q), {
        baseLocale,
        supportedLocales,
        legacyLocale,
      });
      resolvedLocale = { base: prompted.baseLocale, supported: prompted.supportedLocales };
      if (!flags.globalSchema) {
        const ans = await rl.question("Also install ddd-driven schema globally? [y/N]: ");
        globalSchema = ans.trim().toLowerCase() === "y";
      }
    } finally {
      rl.close();
    }
  } else {
    resolvedLocale = normalizeLocaleConfig({
      baseLocale,
      supportedLocales,
      legacyLocale,
    });
    baseBranch = baseBranch !== undefined ? normalizeBaseBranch(baseBranch) : detectedBaseBranch;
  }

  projectName = projectName || defaultName;
  contextName = toKebabCase(contextName || projectName);
  contextCode = deriveContextCode(contextName, contextCode);
  lang = (lang || "typescript").toLowerCase();
  dist = (dist || "docker").toLowerCase();

  if (!VALID_LANGS.has(lang)) {
    throw new Error(`Unsupported language '${lang}'. Expected: typescript, python, go, rust`);
  }
  if (!VALID_DISTS.has(dist)) {
    throw new Error(`Unsupported distribution '${dist}'. Expected: docker, binary, library`);
  }

  const tools = flags.tools
    ? flags.tools
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : ["antigravity", "claude", "hermes", "github-copilot"];

  return {
    targetDir,
    projectName,
    contextName,
    contextCode,
    baseBranch,
    baseLocale: resolvedLocale.base,
    supportedLocales: resolvedLocale.supported,
    lang,
    dist,
    tools,
    globalSchema,
  };
}

export async function runCli(argv) {
  if (argv[0] === "loop" && (argv.includes("--help") || argv.includes("-h"))) {
    printLoopHelp();
    return 0;
  }
  if (argv[0] === "review" && (argv.includes("--help") || argv.includes("-h"))) {
    printReviewHelp();
    return 0;
  }
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    printHelp();
    return 0;
  }

  const command = argv[0];
  let flags;
  try {
    flags = parseFlags(argv.slice(1));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 1;
  }

  if (command === "init") {
    try {
      const opts = await promptMissingInitOptions(flags);
      const result = initProject(opts);
      console.log(`Initialized OpenSpec + DDD project at ${result.targetDir}`);
      console.log(`  Language:     ${opts.lang}`);
      console.log(`  Context:      ${opts.contextName} (${opts.contextCode})`);
      console.log(
        `  Locale:       base=${opts.baseLocale}, supported=${opts.supportedLocales.length > 0 ? opts.supportedLocales.join(",") : "none"}`
      );
      console.log(`  Distribution: ${opts.dist}`);
      console.log(`  Schemas:      ${result.schemaPaths.join(", ")}`);
      console.log(`  Files:        ${result.filesCreated} skeleton files generated`);
      return 0;
    } catch (err) {
      console.error(`Init failed: ${err.message}`);
      return 1;
    }
  }

  if (command === "verify") {
    const targetDir = flags.target || ".";
    const report = verifyProject(targetDir, { base: flags.base, profile: flags.profile });
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else if (report.ok) {
      const detail =
        report.stats.profile === "docs"
          ? `${report.stats.docFilesChecked ?? 0} doc files checked`
          : `${report.stats.filesChecked} source files, ${report.stats.driverFilesChecked} driver files checked`;
      console.log(`PASS: Governance verification succeeded for ${report.target} (${detail})`);
      if (report.stats.evidenceSkipped) {
        console.log("  SKIP: No active OpenSpec changes found for evidence check");
      }
      for (const warn of report.warnings) {
        console.warn(`  WARN: ${warn}`);
      }
    } else {
      console.error(`FAIL: Governance verification failed for ${report.target}:`);
      for (const err of report.errors) {
        console.error(`  - ${err}`);
      }
      for (const warn of report.warnings) {
        console.warn(`  WARN: ${warn}`);
      }
    }
    return report.ok ? 0 : 1;
  }

  if (command === "trace") {
    const targetDir = flags.target || ".";
    const format = flags.format || "markdown";
    const report = analyzeTraceability(targetDir, {
      includeChanges: Boolean(flags.includeChanges),
    });
    if (format === "json") {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const outPath = writeTraceabilityMatrix(targetDir, report);
      console.log(
        `Generated ${outPath} (${report.summary.requirements} REQ, ${report.summary.scenarios} SCN, ${report.summary.testCases} cases)`
      );
      if (!report.ok) {
        for (const err of report.errors) {
          console.error(`  - ${err}`);
        }
      }
    }
    if (flags.check && !report.ok) {
      return 1;
    }
    return 0;
  }

  if (command === "roadmap") {
    const targetDir = flags.target || ".";

    if (flags.close) {
      const changedFiles = flags["changed-files"]
        ? fs
            .readFileSync(flags["changed-files"], "utf8")
            .split(/\r?\n/)
            .filter((line) => line.trim() !== "")
        : [];
      const prBody = flags["pr-body-file"]
        ? fs.readFileSync(flags["pr-body-file"], "utf8")
        : "";
      const result = closeMergedPr(targetDir, {
        changedFiles,
        prTitle: flags["pr-title"] || "",
        prBody,
        date: flags.date,
        dryRun: Boolean(flags.dryRun),
      });
      if (flags.json) {
        console.log(JSON.stringify(result, null, 2));
      } else if (!result.ok) {
        console.error(`FAIL: Post-merge close failed for ${result.root}:`);
        for (const err of result.errors) {
          console.error(`  - ${err}`);
        }
      } else if (result.skipped) {
        console.log(`SKIP: No linked issues or active changes matched in ${result.root}`);
      } else {
        const prefix = result.dryRun ? "DRY-RUN" : "CLOSED";
        console.log(
          `${prefix}: ${result.archivedChanges.length} change(s) archived, ${result.updatedIssues.length} issue(s) marked done, ${result.stampedTranslations.length} translation(s) re-stamped`
        );
        for (const warn of result.warnings) {
          console.warn(`  ! ${warn}`);
        }
      }
      return result.ok ? 0 : 1;
    }

    if (flags.flow) {
      const flow = buildIssueFlowReport({ targetDir, runId: flags["run-id"] || null });
      if (flags.json) {
        console.log(JSON.stringify(flow, null, 2));
      } else {
        console.log(
          `Issue Flow for ${flow.target}: total=${flow.totalIssues}, human=${flow.byOrigin.human.total}, ai-sub-issue=${flow.byOrigin["ai-sub-issue"].total}, exceptions=${flow.exceptions.length}`
        );
        console.log(`  human: ${JSON.stringify(flow.byOrigin.human.byStatus)}`);
        console.log(`  ai-sub-issue: ${JSON.stringify(flow.byOrigin["ai-sub-issue"].byStatus)}`);
        if (flow.loop) {
          console.log(`  loop (${flow.loop.runId}): status=${flow.loop.status}, report=${flow.loop.reportPath}`);
        }
      }
      return 0;
    }

    if (flags.write) {
      const loaded = loadIssueFiles(targetDir);
      if (!loaded.exists) {
        if (flags.json) {
          console.log(
            JSON.stringify({ ok: true, skipped: true, target: targetDir, written: [] }, null, 2)
          );
        } else {
          console.log(`SKIP: No docs/issues/ directory in ${targetDir}`);
        }
        return 0;
      }
      const paths = writeRoadmap(targetDir, loaded.issues);
      const result = {
        ok: loaded.errors.length === 0,
        target: targetDir,
        issues: loaded.issues.length,
        written: [paths.enPath, paths.jaPath],
        errors: loaded.errors,
      };
      if (flags.json) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        console.log(
          `Generated ${paths.enPath} and ${paths.jaPath} (${loaded.issues.length} issues)`
        );
        for (const err of loaded.errors) {
          console.error(`  - ${err}`);
        }
      }
      return result.ok ? 0 : 1;
    }

    const report = checkRoadmap(targetDir, { base: flags.base });
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else if (!report.ok) {
      console.error(`FAIL: Roadmap verification failed for ${report.root}:`);
      for (const err of report.errors) {
        console.error(`  - ${err}`);
      }
    } else if (report.skipped) {
      console.log(`SKIP: No docs/issues/ directory in ${report.root}`);
    } else {
      console.log(
        `PASS: Roadmap verification succeeded for ${report.root} (${report.summary.issues} issues, ${report.summary.proposals} proposals)`
      );
    }
    return report.ok ? 0 : 1;
  }

  if (command === "glossary") {
    const targetDir = flags.target || ".";
    const report = verifyGlossary(targetDir);
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else if (report.skipped) {
      console.log(`SKIP: No docs/glossary.md in ${report.target}`);
    } else if (report.ok) {
      console.log(
        `PASS: Glossary verification succeeded for ${report.target} (${report.terms.english} English terms, ${report.terms.japanese} Japanese terms)`
      );
    } else {
      console.error(`FAIL: Glossary verification failed for ${report.target}:`);
      for (const err of report.errors) {
        console.error(`  - ${err}`);
      }
    }
    return report.ok ? 0 : 1;
  }

  if (command === "evidence") {
    const targetDir = flags.target || ".";
    if (flags.index) {
      try {
        const res = generateEvidenceIndex(targetDir, flags.change, { write: true });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Generated evidence index at ${res.indexPath} (${res.count} task(s))`
          );
        }
        return 0;
      } catch (err) {
        if (flags.json) {
          console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
        } else {
          console.error(`Evidence index failed: ${err.message}`);
        }
        return 1;
      }
    }
    const report = verifyEvidence(targetDir, {
      change: flags.change,
      reproduce: Boolean(flags.reproduce),
    });
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else if (report.skipped) {
      console.log(`SKIP: No active OpenSpec changes found in ${report.target}`);
    } else if (report.ok) {
      console.log(
        `PASS: Evidence verification succeeded for ${report.target} (${report.summary.changes} active changes, ${report.summary.verified}/${report.summary.tasks} [verify] tasks verified)`
      );
      for (const skippedItem of report.skippedReproduce || []) {
        console.log(
          `SKIP: [${skippedItem.change}/${skippedItem.taskId}] ${skippedItem.script} (${skippedItem.reason})`
        );
      }
    } else {
      console.error(`FAIL: Evidence verification failed for ${report.target}:`);
      for (const skippedItem of report.skippedReproduce || []) {
        console.log(
          `SKIP: [${skippedItem.change}/${skippedItem.taskId}] ${skippedItem.script} (${skippedItem.reason})`
        );
      }
      for (const err of report.errors) {
        console.error(`  - ${err}`);
      }
    }
    return report.ok ? 0 : 1;
  }

  if (command === "doctor") {
    if (flags.dist !== undefined && !VALID_DISTS.has(flags.dist)) {
      console.error(
        `Unsupported distribution '${flags.dist}'. Expected: docker, binary, library`
      );
      return 1;
    }
    let report;
    try {
      report = inspectToolchains({
        targetDir: flags.target || ".",
        distribution: flags.dist,
        requireAll: Boolean(flags.requireAll),
      });
    } catch (err) {
      console.error(`doctor failed: ${err.message}`);
      return 1;
    }
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatDoctorReport(report));
    }
    return report.ok ? 0 : 1;
  }

  if (command === "pr-scope") {
    try {
      let exceptionReason = flags["exception-reason"] || "";
      let batchMetadata = null;
      if (flags["pr-body-file"] !== undefined) {
        const prBody = fs.readFileSync(flags["pr-body-file"], "utf8");
        if (String(exceptionReason).trim() === "") {
          exceptionReason = extractExceptionReasonFromPrBody(prBody);
        }
        batchMetadata = extractBatchMetadataFromPrBody(prBody);
      }
      const targetDir = flags.target || ".";
      const loadedCfg = loadProjectConfig(targetDir);
      const defaultBaseBranch = loadedCfg.config?.git?.baseBranch || "master";
      const batchBranchPatterns = loadedCfg.config?.git?.batchBranchPatterns || [
        "epic/*",
        "release/*",
      ];
      const report = analyzePrScope({
        targetDir,
        base: flags.base || `origin/${defaultBaseBranch}`,
        maxFiles: flags["max-files"] !== undefined ? flags["max-files"] : DEFAULT_MAX_FILES,
        maxLines: flags["max-lines"] !== undefined ? flags["max-lines"] : DEFAULT_MAX_LINES,
        allowMultiple: Boolean(flags.allowMultiple),
        exceptionReason,
        headBranch: flags.head,
        batchBranchPatterns,
        batchLabel: Boolean(flags.batchLabel),
        batchMetadata,
      });
      if (flags.json) {
        console.log(JSON.stringify(report, null, 2));
      } else if (report.ok) {
        console.log(
          `PASS: PR scope check succeeded (${report.changes.length} change(s), ${report.files} file(s), ${report.totalLines} line(s))`
        );
        for (const msg of report.info || []) console.log(`  INFO: ${msg}`);
        for (const w of report.warnings) console.warn(`  WARN: ${w}`);
      } else {
        console.error("FAIL: PR scope check failed:");
        for (const e of report.errors) console.error(`  - ${e}`);
        for (const msg of report.info || []) console.log(`  INFO: ${msg}`);
        for (const w of report.warnings) console.warn(`  WARN: ${w}`);
      }
      return report.ok ? 0 : 1;
    } catch (err) {
      console.error(`PR scope check failed: ${err.message}`);
      return 1;
    }
  }

  if (command === "loop") {
    const sub = flags._[0] || (flags.check ? "check" : "");
    const targetDir = flags.target || ".";
    try {
      if (sub === "init") {
        const loadedCfg = loadProjectConfig(targetDir);
        const defaultBaseBranch = loadedCfg.config?.git?.baseBranch || "master";
        const res = initLoopRun({
          targetDir,
          runId: flags["run-id"],
          mode: flags.mode,
          reviewUnit: flags.unit,
          branch: flags.branch,
          baseBranch: flags.base || defaultBaseBranch,
          force: Boolean(flags.force),
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Initialized loop run '${res.state.runId}' (${res.state.mode}, unit=${res.state.reviewUnit}) at ${res.statePath}`
          );
        }
        return 0;
      }

      if (sub === "checkpoint") {
        const todo = flags.todo
          ? parsePipeEntry(flags.todo, ["id", "summary", "configKey", "trigger"], "todo")
          : undefined;
        const risk = flags.risk
          ? parsePipeEntry(flags.risk, ["id", "severity", "summary", "mitigation"], "risk")
          : undefined;
        const res = recordCheckpoint({
          targetDir,
          runId: flags["run-id"],
          change: flags.change,
          issueId: flags.issue,
          status: flags.status,
          runStatus: flags["run-status"],
          note: flags.note,
          specDiffSummary: flags["spec-diff"],
          behaviorSummary: flags.behavior,
          evidencePath: flags.evidence,
          todo,
          risk,
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Recorded checkpoint for '${res.state.runId}' (${res.state.checkpoints.length} checkpoint(s), status=${res.state.status})`
          );
        }
        return 0;
      }

      if (sub === "todo-resolve") {
        const res = resolveProvisionalTodo({
          targetDir,
          runId: flags["run-id"],
          todoId: flags["todo-id"],
          resolution: flags.resolution,
          note: flags.note || "",
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Resolved provisional TODO '${res.todo.id}' in '${res.state.runId}' -> ${res.todo.resolution}`
          );
        }
        return 0;
      }

      if (sub === "guard") {
        const res = evaluateLoopGuard({
          targetDir,
          runId: flags["run-id"],
          change: flags.change || "",
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else if (res.allowed) {
          console.log(
            `ALLOW: Loop '${flags["run-id"]}' within budgets (changes=${res.usage.changes}/${res.budgets.maxChanges}, iterations=${res.usage.iterations}/${res.budgets.maxIterations})`
          );
        } else {
          console.error(`BLOCK: Loop '${flags["run-id"]}' cannot continue:`);
          for (const reason of res.reasons) console.error(`  - ${reason}`);
        }
        return res.allowed ? 0 : 1;
      }

      if (sub === "pause" || sub === "resume") {
        const paused = sub === "pause";
        const res = setKillSwitch({
          targetDir,
          paused,
          reason: flags.reason || "",
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            paused
              ? `Paused loop execution via ${res.file}${res.reason ? ` (${res.reason})` : ""}`
              : `Resumed loop execution (cleared ${res.file})`
          );
        }
        return 0;
      }

      if (sub === "review-cycle") {
        const res = recordReviewCycle({
          targetDir,
          runId: flags["run-id"],
          change: flags.change,
          reviewer: flags.reviewer || "independent-subagent",
          blockingFindings: flags.blocking !== undefined ? Number(flags.blocking) : 0,
          resolvedFindings: flags.resolved !== undefined ? Number(flags.resolved) : 0,
          deterministicPassed: Boolean(flags.passed),
          outcome: flags.outcome,
          note: flags.note || "",
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Recorded review cycle #${res.entry.iteration} for '${res.entry.change}' (${res.entry.outcome})`
          );
        }
        return 0;
      }

      if (sub === "rollback") {
        const res = planRollback({
          targetDir,
          runId: flags["run-id"],
          commitSha: flags.commit,
          reason: flags.reason || "",
          execute: Boolean(flags.execute),
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `${res.entry.executed ? "Executed" : "Planned"} rollback: ${res.command} (audit: ${res.auditPath})`
          );
        }
        return 0;
      }

      if (sub === "sub-issue-check") {
        const res = checkSubIssueCreation({
          targetDir,
          parentId: flags.parent,
          title: flags.title,
          runId: flags["run-id"] || null,
          maxPerParent:
            flags["max-per-parent"] !== undefined ? Number(flags["max-per-parent"]) : 10,
          maxPerLoop:
            flags["max-per-loop"] !== undefined ? Number(flags["max-per-loop"]) : 20,
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else if (res.allowed) {
          console.log(
            `ALLOW: Sub-Issue under '${flags.parent}' permitted (parent=${res.parentCount}, loop=${res.loopCount})`
          );
        } else {
          console.error(
            `BLOCK${res.escalate ? " [ESCALATE]" : ""}: ${res.reason}`
          );
        }
        return res.allowed ? 0 : 1;
      }

      if (sub === "report") {
        const res = generateLoopReport({
          targetDir,
          runId: flags["run-id"],
          write: !flags.stdout,
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else if (flags.prSummary) {
          console.log(res.prSummary);
        } else if (flags.stdout) {
          console.log(res.markdown);
        } else {
          console.log(`Generated loop report at ${res.reportPath}`);
          console.log(res.prSummary);
        }
        return 0;
      }

      if (sub === "check") {
        const report = checkLoopRuns({ targetDir });
        if (flags.json) {
          console.log(JSON.stringify(report, null, 2));
        } else if (report.skipped) {
          console.log(`SKIP: No loop runs found under docs/loops/ in ${report.target}`);
        } else if (report.ok) {
          console.log(
            `PASS: Loop verification succeeded for ${report.target} (${report.runs.length} run(s) checked)`
          );
        } else {
          console.error(`FAIL: Loop verification failed for ${report.target}:`);
          for (const err of report.errors) {
            console.error(`  - ${err}`);
          }
        }
        return report.ok ? 0 : 1;
      }

      printLoopHelp();
      return sub ? 1 : 0;
    } catch (err) {
      if (flags.json) {
        console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
      } else {
        console.error(`Loop command failed: ${err.message}`);
      }
      return 1;
    }
  }

  if (command === "review") {
    const sub = flags._[0] || (flags.write ? "guide" : flags.check ? "check" : "");
    const targetDir = flags.target || ".";
    try {
      if (flags.help) {
        printReviewHelp();
        return 0;
      }
      if (sub === "guide") {
        const res = generateReviewGuide({
          targetDir,
          change: flags.change,
          base: flags.base || null,
          write: true,
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Generated human review guide at ${res.guidePath} (${res.requirementCount} requirement(s))`
          );
        }
        return 0;
      }
      if (sub === "finding") {
        const res = recordReviewFinding({
          targetDir,
          change: flags.change,
          scope: flags.scope || "persistent",
          commentId: flags["comment-id"],
          githubCommentId: flags["github-comment-id"] || "",
          perspective: flags.perspective || "general",
          groupKey: flags.group || "",
          reviewer: flags.reviewer || "",
          source: flags.source || "review",
          content: flags.content || "",
          status: flags.status || "open",
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(`Recorded review finding '${res.finding.commentId}' at ${res.findingPath}`);
        }
        return 0;
      }

      if (sub === "perspective") {
        const res = setPerspectiveProgress({
          targetDir,
          change: flags.change,
          scope: flags.scope || "persistent",
          perspective: flags.perspective,
          status: flags.status,
          reviewer: flags.reviewer || "",
          note: flags.note || "",
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Updated perspective '${res.record.perspective}' -> ${res.record.status} at ${res.progressPath}`
          );
        }
        return 0;
      }

      if (sub === "consolidate") {
        const res = consolidateReviewFindings({
          targetDir,
          change: flags.change,
          scope: flags.scope || "persistent",
          force: Boolean(flags.force),
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(
            `Consolidated ${res.consolidation.records.length} record(s) at ${res.feedbackPath} (deleteGithubCommentIds=${res.consolidation.deleteGithubCommentIds.length})`
          );
        }
        return 0;
      }

      if (sub === "resolve") {
        const res = updateFindingResolution({
          targetDir,
          change: flags.change,
          scope: flags.scope || "persistent",
          reviewId: flags["review-id"],
          status: flags.status,
          addressedBy: flags["addressed-by"],
          closedBy: flags["closed-by"],
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          console.log(`Updated review record '${res.record.id}' -> ${res.record.status}`);
        }
        return 0;
      }

      if (sub === "check") {
        const report = checkReviews({ targetDir, change: flags.change || null });
        if (flags.json) {
          console.log(JSON.stringify(report, null, 2));
        } else if (report.skipped) {
          console.log(`SKIP: No review feedback records found in ${report.target}`);
        } else if (report.ok) {
          console.log(
            `PASS: Review feedback verification succeeded for ${report.target} (${report.checked} directory(ies) checked)`
          );
        } else {
          console.error(`FAIL: Review feedback verification failed for ${report.target}:`);
          for (const err of report.errors) {
            console.error(`  - ${err}`);
          }
        }
        return report.ok ? 0 : 1;
      }

      printReviewHelp();
      return sub ? 1 : 0;
    } catch (err) {
      if (flags.json) {
        console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
      } else {
        console.error(`Review command failed: ${err.message}`);
      }
      return 1;
    }
  }

  if (command === "i18n") {
    const sub = flags._[0];
    const fileArg = flags._[1];
    if (sub !== "stamp" || !fileArg) {
      console.error("Usage: ai-ddd i18n stamp [--target <dir>] <translation-file>");
      return 1;
    }
    try {
      const res = stampTranslationFile(flags.target || ".", fileArg);
      if (res.kind === "catalog") {
        console.log(
          `Stamped ${res.lock} for ${res.locale} (source=${path.basename(res.base)}, sha256=${res.sha256.slice(0, 12)}...)`
        );
      } else {
        console.log(`Stamped ${res.translation} (sha256=${res.sha256.slice(0, 12)}...)`);
      }
      return 0;
    } catch (err) {
      console.error(`i18n stamp failed: ${err.message}`);
      return 1;
    }
  }

  if (command === "install-schema") {
    const paths = installSchema({
      targetDir: flags.globalSchema && !flags.target ? undefined : flags.target || ".",
      globalSchema: Boolean(flags.globalSchema),
    });
    console.log(`Installed ddd-driven schema to:\n  ${paths.join("\n  ")}`);
    return 0;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  return 1;
}
