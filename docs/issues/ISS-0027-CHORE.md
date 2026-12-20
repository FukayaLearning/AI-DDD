---
id: ISS-0027-CHORE
status: done
category: DOC
agreed: 2026-12-07
change: issue-parameters
source: https://github.com/FukayaLearning/AI-DDD/issues/27
title: Rename the issue open-questions section to parameters
title_ja: 課題の「未決」セクションを「パラメーター」に改名する
---

# ISS-0027-CHORE: Rename the issue open-questions section to parameters

## Request

Call the variable elements of an issue "Parameters" (`パラメーター`) instead of "Open Questions" (`未決`). Leaving an "Open Questions" heading even after decisions are made makes it hard to tell what is still undecided.

## Problem

- Many `docs/issues/ISS-*.md` files and GitHub Issue bodies use `## 未決`.
- Even after a human makes decisions, the `## 未決` heading remains, making it hard to tell whether items are decided or undecided.
- Adding a separate `## 決定事項` section separates each parameter from its chosen value.

## Expected State

- Group an issue's variable elements under the `## パラメーター` section.
- Each parameter has a sequential number and options, and records the human-chosen option with `[x]`.
- Unify "未決" to "パラメーター" across `docs/issue-rules.md`, `docs/issues/*.md`, `AGENTS.md`, `CLAUDE.md`, and `README.md`.
- Regenerate `docs/roadmap.md` / `docs/roadmap.ja.md`.

## Parameters

* [x] 1. Scope: Rename all pre-issues and policy documents in the repository in bulk (Option A)

## Source

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/27
- Agreed date: 2026-12-07
