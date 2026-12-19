# Proposal

Issue: ISS-0030-CHORE

## Why

AI-DDD は GitHub 上で公開（`PUBLIC`）されているにもかかわらず、ルートに `LICENSE` ファイルが存在せず（`licenseInfo: null`）、`package.json` の `license` フィールドおよび `README.md` の License セクションもない。利用者が再利用・改変・再配布の条件を明確に判断できるよう、OpenSpec 本体に合わせた MIT License をリポジトリに明記する。

## What Changes

- リポジトリルートに標準の MIT License 本文を収めた `LICENSE` ファイルを新規作成する（著作権表記: `Copyright (c) 2026 Takashi Fukaya`、パラメーター1 選択肢A・パラメーター2 選択肢A）。
- ルートの `package.json` に SPDX 識別子 `"license": "MIT"` を追加する（パラメーター3 選択肢A）。
- ルートの `README.md` 末尾に英語の `## License` セクションを追加し、MIT License 採用の旨と `LICENSE` への相対リンクを明記する（パラメーター3 選択肢A）。
- `docs/issues/ISS-0030-CHORE.md` を更新する（`status: proposed` / `change: add-repository-license`、`## 未決` を `## パラメーター` に改名、パラメーター 1〜4 の確定結果を `[x]` で記録、`期待する姿` から `examples/*` の条件付き記述を整理）。
- `node bin/ai-ddd.js roadmap --write --target .` で `docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。
- GitHub Issue #30 の本文を `docs/issues/ISS-0030-CHORE.md` の本文と同期する。
- 本変更は AI-DDD リポジトリ自体のライセンス整備に限定し、`ai-ddd init` でのライセンス生成は不要のため実装せず、別課題も起票しない（パラメーター4 選択肢A）。

## Capabilities

### New Capabilities

なし。文書・メタデータの整備のみであり、システムの観測可能な振る舞いは変わらない。`.openspec.yaml` に `skip_specs: true` を設定する。

### Modified Capabilities

なし。

## Impact

- **Root / Docs**: `LICENSE`（新規）、`package.json`、`README.md`、`docs/issues/ISS-0030-CHORE.md`、`docs/roadmap.md` / `docs/roadmap.ja.md`（生成物）。
- **GitHub**: Issue #30 の本文同期。
- **Out of scope**: `examples/*` の各マニフェスト（`package.json` / `pyproject.toml` / `Cargo.toml` / `go.mod`）、`skills/ddd-workflow/SKILL.md`、同梱 OpenSpec スキル群（`.agents/`・`.claude/`・`.github/`・`.hermes/` の `skills/openspec-*/SKILL.md`）の frontmatter、`ai-ddd init` のライセンス生成（不要・別課題の起票もなし）。
