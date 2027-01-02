---
id: ISS-0020-FEATURE
status: proposed
category: QUAL
agreed: 2026-12-02
change: evidence-freshness-and-index
source: https://github.com/FukayaLearning/AI-DDD/issues/20
title: Verify evidence freshness and reproducibility, and generate index.md
title_ja: evidence の鮮度・再現性を検査し、index.md を生成する
---

# ISS-0020-FEATURE: Verify evidence freshness and reproducibility, and generate index.md

## Request
Mechanically verify that evidence is valid for the current code and that a third party can re-run it and obtain the same result.

## Problem
- `ai-ddd evidence --check` only checks README labels and the existence of `check.sh`/`result.txt`.
- It does not check whether the README's `Commit:` is an ancestor of the current `HEAD`, or whether target files have been modified since that commit.
- It does not re-run `check.sh` to verify it matches `result.txt`.
- It does not check the existence or completeness of `evidence/index.md` required by the `change-evidence` spec. The 2 most recent archived changes lack `index.md`.
- When evidence is stale or non-reproducible, it is hard to detect in human review.

## Expected Outcome
- Add the following to `ai-ddd evidence --check`:
  - `Commit:` in `README.md` is an ancestor of `HEAD`.
  - No files listed in `Files:` have been modified since `Commit:` (or an explicit record exists allowing the change).
  - `evidence/index.md` covers all `[verify]` tasks.
- With `ai-ddd evidence --check --reproduce`, run each `check.sh` and check whether it matches `EXIT_CODE` in `result.txt` (opt-in because it is heavy).
- Generate `index.md` with `ai-ddd evidence --index --change <name>`.
- Report task ID, file, and expected/actual values on failure.

## Parameters

* [x] 1. How much change after `Commit:` to allow (e.g., excluding evidence files themselves, translations, etc.)
  * [ ] Option A: Allow no changes at all (Note: causes unnecessary failures when updating translations or evidence files themselves)
  * [x] Option B: Exclude evidence files themselves and translations (Recommended: permits regenerating evidence and updating translations while still detecting changes to target code)
  * [ ] Option C: Allow changes and only warn (Note: misses staleness)
* [x] 2. How to handle runtime environment dependencies for `--reproduce` (Docker / Go / Python / Rust): Option B (opt-in and explicitly log skip reason when toolchains are missing)
  * [ ] Option A: Require in all environments (Note: cannot run locally when toolchains are missing)
  * [x] Option B: Make it opt-in and explicitly log the skip reason when toolchains are missing (Recommended: absorbs differences between CI and local environments while still checking reproducibility)
  * [ ] Option C: Do not run it (Note: cannot verify reproducibility)
* [x] 3. Whether to retroactively apply `index.md` to already archived changes: Option B (require only for future changes and grandfather past ones)
  * [ ] Option A: Retroactively apply to all (Note: high cost to rewrite past changes)
  * [x] Option B: Require only for future changes and grandfather past ones (Recommended: improves future quality without breaking existing evidence)
  * [ ] Option C: Do not retroactively apply (Note: past changes remain harder to audit)
* [x] 4. Column structure of `index.md`: Option A (`Task / Commit / Files / Evidence path / Result`)
  * [x] Option A: Task / Commit / Files / Evidence path / Result (Recommended: lets reviewers see evidence at a glance and matches existing README labels)
  * [ ] Option B: Copy the full README text (Note: duplicates content and doubles maintenance)
  * [ ] Option C: Do not fix columns (Note: cannot be checked mechanically)

## Source
- Origin: 2026-12-02 review-load review
- Agreed: 2026-12-02
