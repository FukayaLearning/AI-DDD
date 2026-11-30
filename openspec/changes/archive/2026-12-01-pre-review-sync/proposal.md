# Proposal

Issue: ISS-0015-FEATURE

## Why

PR #14 のレビューで、レビュー依頼前に base ブランチの最新変更を取り込み、生成 roadmap の競合を解消する作業を手作業で依頼した。`docs/roadmap.md` / `docs/roadmap.ja.md` は `docs/issues/` から生成されるため、base 側の更新で競合しうる。同期・再生成・再検査が AI や人間の判断に依存していると、レビューの手戻りと PR の自動クローズ失敗が繰り返される。レビュー前の同期と生成物の鮮度を機械的に検査する仕組みを導入する。

## What Changes

- `ai-ddd roadmap --check --target <dir> --base <ref>` を追加する。現在のブランチが `<ref>` を含まない場合、および roadmap が陳腐化している場合に終了コード 1 で失敗する。
- GitHub Actions ワークフロー `.github/workflows/pr-check.yml` を追加する。PR 時に base ブランチを取り込み、`roadmap --check --base` と roadmap の再生成・差分検査、`npm test`、`npm run verify:examples` を実行し、同期漏れ・生成物の陳腐化・テスト失敗で PR を失敗させる。
- `AGENTS.md` / `CLAUDE.md` / `README.md` に「レビュー前に base を取り込み、roadmap を再生成・検査する」手順を追記する。
- Git 管理下でないプロジェクトでは `--base` 検査をスキップする。

## Capabilities

### New Capabilities
- `pre-review-sync`: レビュー前の base ブランチ同期、生成 roadmap の再生成・鮮度検査、および PR 時の CI ゲートを定義する。

### Modified Capabilities
- `cli-installer`: `ai-ddd roadmap --check` に `--base <ref>` を追加する。

## Impact

- **Code**: `src/cli.js`（`--base` フラグ）、`src/roadmap.js`（base 同期検査）、`tests/roadmap.test.mjs` / `tests/cli.test.mjs`（テスト）。
- **CI**: `.github/workflows/pr-check.yml`（新規）。
- **Docs**: `AGENTS.md` / `CLAUDE.md` / `README.md`。
- **Out of scope**: CI が自動で merge commit を作成して push する機能（失敗させて人間が取り込む方式を採る）。
