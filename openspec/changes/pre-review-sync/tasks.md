# Tasks

## 1. CLI base sync check

- [x] 1.1 `src/roadmap.js` の `checkRoadmap` に `--base` オプションを追加し、`git merge-base --is-ancestor <ref> HEAD` で behind を検出する。Git 管理下でない場合はスキップし、base ref が存在しない場合は明示的に失敗する。`src/cli.js` で `flags.base` を渡す。`tests/roadmap.test.mjs` に behind / up-to-date / non-Git の単体テストを追加し、`node tests/roadmap.test.mjs` が通ることを確認する
- [x] 1.2 `tests/cli.test.mjs` に `roadmap --check --base` のケースを追加し、`node tests/cli.test.mjs` が通ることを確認する
- [x] 1.3 [verify] `node tests/roadmap.test.mjs` と `node tests/cli.test.mjs` を実行し、全ケースが通ることを確認する。`evidence/1.3/` に `README.md`・`check.sh`・`result.txt` を置く
- [x] 1.4 `docs/issues/ISS-0015-FEATURE.md` を作成し、`status: proposed` / `change: pre-review-sync` / `agreed: 2026-12-01` / `category: TOOL` を設定する。`ai-ddd roadmap --write --target .` で roadmap を再生成し、`ai-ddd roadmap --check --target .` が通ることを確認する

## 2. CI pre-review gate

- [ ] 2.1 `.github/workflows/pr-check.yml` を追加する。`pull_request`（opened / synchronize / reopened）で、`fetch-depth: 0` の checkout、Node 22 の setup、`git fetch origin <base>`、`roadmap --check --base origin/<base>`、`roadmap --write` + `git diff --exit-code`、`npm test`、`npm run verify:examples` を実行する。lock file がないため `npm ci` / `cache: npm` は使わない
- [ ] 2.2 [verify] `check.sh` でワークフローに必須ステップ（`git fetch origin`、`roadmap --check --target . --base`、`roadmap --write`、`git diff --exit-code`、`npm test`、`npm run verify:examples`）が含まれることを grep で確認し、`roadmap --check --base origin/master` をリポジトリで実行する。`evidence/2.2/` に `README.md`・`check.sh`・`result.txt` を置く

## 3. Documentation

- [ ] 3.1 `README.md` に pre-review sync の手順（`git fetch origin`、`git merge origin/master`、`roadmap --write`、`roadmap --check --base origin/master`）を追記する
- [ ] 3.2 `AGENTS.md` と `CLAUDE.md` に同じ手順を追記し、CI が最終ゲートであることを明記する
- [ ] 3.3 [verify] 文書の整合をレビューし、`evidence/3.3/review.md` に観点・対象ファイル・期待・実測・判定を記録する

## 4. Integration

- [ ] 4.1 [verify] `npm test`、`npm run verify:examples`、`node bin/ai-ddd.js roadmap --check --target . --base origin/master` を実行し、全て通ることを確認する。`evidence/4.1/` に `README.md`・`check.sh`・`result.txt` を置く

## Workflow follow-up

- 人間のレビューを経て change を archive する。
- archive 後、`ai-ddd roadmap --check --target . --base origin/master` と `npm test` を再実行する。
