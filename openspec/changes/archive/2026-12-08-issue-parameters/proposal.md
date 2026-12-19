# Proposal

Issue: ISS-0027-CHORE

## Why

課題の可変要素を「未決」と呼ぶと、人間が決定した後も見出しが「未決」のまま残り、何が未決定なのか読み取りにくい。課題の変数要素を「パラメーター」として統一し、決定済みの値も同じセクションで追えるようにする。

## What Changes

- `docs/issue-rules.md` の「未決」を「パラメーター」に改名し、パラメーターの書き方と決定値の記録方法を更新する。
- `docs/issues/*.md` の `## 未決` / `## 決定事項` を `## パラメーター` に統合する。決定済みの選択肢は `[x]` で残し、パラメーター行に決定値を明記する。
- `AGENTS.md` / `CLAUDE.md` / `README.md` の「未決」表現を「パラメーター」に更新する。
- `ISS-0022-FEATURE` のタイトル・本文の「未決」を「パラメーター」に更新し、`docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。
- GitHub Issue 本文は pre-issue を正として同期する。既存 Issue 本文の一括更新は外向き変更のため、実施前に人間の確認を得る。
- **BREAKING**: 課題テンプレートの見出しが `## 未決` から `## パラメーター` に変わる。

## Capabilities

### New Capabilities

なし。文書・課題テンプレートの規約変更であり、システムの観測可能な振る舞いは変わらない。`.openspec.yaml` に `skip_specs: true` を設定する。

### Modified Capabilities

なし。

## Impact

- **Docs**: `docs/issue-rules.md`、`docs/issues/ISS-*.md`（全 pre-issue）、`AGENTS.md`、`CLAUDE.md`、`README.md`、`docs/roadmap.md` / `docs/roadmap.ja.md`（生成物）。
- **GitHub**: Issue #27 の起票、`ISS-0022-FEATURE` のタイトル・本文更新。既存 Issue 本文の一括同期は外向き変更のため、実施前に確認する。
- **Out of scope**: `ai-ddd roadmap --check` の検査ロジック変更（パラメーターの機械検査は `ISS-0022-FEATURE` の範囲）。
