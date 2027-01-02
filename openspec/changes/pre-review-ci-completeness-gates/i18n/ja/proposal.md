<!-- ai-ddd-translation: source=../../proposal.md sha256=9427131d9832bcbc8e84c062ce9048d3ce9fc3f98e10745c2fc61e44d2766e6a locale=ja -->

# Proposal
Issue: ISS-0019-FEATURE

## Why

現在のレビュー前 CI ゲートでは `ai-ddd evidence --check`、`openspec validate --strict`、ドキュメントリンク検査、`AGENTS.md`/`CLAUDE.md` 同期、トレーサビリティマトリクス鮮度が実行されておらず、`ai-ddd verify` にも `--profile <ddd|docs>` オプションがない。機械検査を CI に組み込むことで人間レビュー前に欠陥を検出し、`ISS-0059-FEATURE` の自律マージの前提を満たす。

## What Changes

- `src/docs-links.js`（`checkDocsLinks`）を追加し、`README` / `docs` / `openspec/specs` / `examples` の相対リンクとアンカー切れを行番号付きで検出する。
- `src/verifier.js` に `checkAgentsClaudeSync`、`src/cli.js` に `verify --profile <ddd|docs>`、`src/evidence.js` にアクティブ変更 0 件時の `skipped: true` ログ、`src/tracer.js` にトレーサビリティ鮮度検査を追加する。
- `.github/workflows/pr-check.yml` に上記ゲートを組み込む。

## Capabilities

### New Capabilities

*（なし）*

### Modified Capabilities

- `cli-installer`
- `pre-review-sync`

## Impact

- 新規: `src/docs-links.js`, `tests/docs-links.test.mjs`。
- 変更: `src/verifier.js`, `src/evidence.js`, `src/tracer.js`, `src/cli.js`, `.github/workflows/pr-check.yml`, `tests/run-all.mjs`。
