---
id: ISS-0027-CHORE
status: proposed
category: DOC
agreed: 2026-12-07
change: issue-parameters
source: https://github.com/FukayaLearning/AI-DDD/issues/27
title: Rename the issue open-questions section to parameters
title_ja: 課題の「未決」セクションを「パラメーター」に改名する
---

# ISS-0027-CHORE: 課題の「未決」セクションを「パラメーター」に改名する

## 要求

課題の可変要素を「未決」ではなく「パラメーター」と呼びたい。決定後も「未決」という見出しが残ると、何が未決定なのかわかりにくい。

## 課題

- `docs/issues/ISS-*.md` と GitHub Issue 本文の多くが `## 未決` を使っている。
- 人間が決定した後も `## 未決` の見出しが残り、決定済みなのか未決定なのか読み取りにくい。
- `## 決定事項` を別に設けると、パラメーターと決定値の対応が分離する。

## 期待する姿

- 課題の可変要素を `## パラメーター` セクションにまとめる。
- 各パラメーターは通し番号と選択肢を持ち、人間が決定した選択肢を `[x]` で記録する。
- `docs/issue-rules.md`、`docs/issues/*.md`、`AGENTS.md`、`CLAUDE.md`、`README.md` の「未決」を「パラメーター」に統一する。
- `docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。

## パラメーター

* [x] 1. 適用範囲: リポジトリ内の全 pre-issue と規約文書を一括で改名する（選択肢A）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/27
- 合意日: 2026-12-07
