---
id: ISS-0030-CHORE
status: done
category: DOC
agreed: 2026-12-18
change: add-repository-license
source: https://github.com/FukayaLearning/AI-DDD/issues/30
title: Add license information to the repository
title_ja: リポジトリにライセンス情報を追加する
---

# ISS-0030-CHORE: Add license information to the repository

## Request

Explicitly state license information in the AI-DDD repository so users can clearly determine the terms for reuse, modification, and redistribution.

## Problem

- The repository is public (`PUBLIC`) on GitHub, but there is no `LICENSE` file at the root (and GitHub's `licenseInfo` is unset).
- The root `package.json` has no `license` field.
- `README.md` contains no license information.
- The manifests under `examples/*` (`package.json` / `pyproject.toml` / `Cargo.toml`) also lack license information, leaving usage terms unclear.

## Expected State

- Place a `LICENSE` file at the repository root so GitHub automatically recognizes the license.
- Add a `license` field with the appropriate SPDX identifier to the root `package.json`.
- Add a License section to `README.md` stating the adopted license and referencing the `LICENSE` file.

## Parameters

* [x] 1. License type to adopt: MIT License (Option A)
  * [x] Option A: MIT License (Recommended: lowest barrier to adoption as an OSS tool/template and easy for both companies and individuals to use)
  * [ ] Option B: Apache License 2.0 (Note: requires explicit patent clauses and NOTICE management, slightly more overhead than MIT)
  * [ ] Option C: Other license (BSD-3-Clause / MPL-2.0 / GPL, etc.) (Note: copyleft licenses restrict reuse conditions for generated artifacts and reference implementations)
* [x] 2. Copyright notice in the `LICENSE` file (Copyright holder / Year): `Copyright (c) 2026 Takashi Fukaya` (Option A)
  * [x] Option A: Use the GitHub owner name (e.g., `2026 FukayaLearning` or `2026 Takashi Fukaya`) (Recommended: matches actual repository ownership and keeps attribution clear)
  * [ ] Option B: Use the project name (e.g., `2026 AI-DDD Contributors`) (Note: can make legal attribution ambiguous)
* [x] 3. Scope of license information in the repository: limited to root `LICENSE`, `package.json`, and the License section of `README.md` (Option A)
  * [x] Option A: Add the root `LICENSE`, the `license` field in `package.json`, and the License section in `README.md` (Recommended: covers GitHub auto-detection, npm package conventions, and visibility to readers with minimal changes)
  * [ ] Option B: In addition to Option A, also specify the license in the `examples/*` manifests (`package.json` / `pyproject.toml` / `Cargo.toml`) (Note: provides consistent attribution across all 4 language reference implementations, but expands the change scope)
  * [ ] Option C: Add only the root `LICENSE` file (Note: makes the license type less visible from `package.json` and `README.md`)
* [x] 4. Whether to include license generation for projects created by `ai-ddd init`: limit this issue to maintaining the AI-DDD repository itself; `ai-ddd init` support is not needed (and no separate issue will be filed) (Option A)
  * [x] Option A: Limit this issue to licensing the AI-DDD repository itself and split `ai-ddd init` support into a separate issue (`FEATURE`) (Recommended: preserves the "1 issue = 1 requirement = 1 change" principle and separates CLI spec changes from documentation maintenance)
  * [ ] Option B: Also implement license generation in `ai-ddd init` (e.g., `--license` option) within this issue (Note: mixes CLI specs, tests, and 4-language skeleton changes, increasing review load)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/30
- Agreed date: 2026-12-18
