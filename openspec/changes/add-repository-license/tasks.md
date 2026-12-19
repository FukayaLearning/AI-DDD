# Tasks

## 1. Root license and package metadata

- [x] 1.1 リポジトリルートに標準の MIT License 本文を収めた `LICENSE` を新規作成する（著作権表記: `Copyright (c) 2026 Takashi Fukaya`、独自注釈・見出しを追加しない）。ファイルが存在し著作権行が含まれることを確認する
- [x] 1.2 ルートの `package.json` に SPDX 識別子 `"license": "MIT"` を追加し、`node -e "const p = JSON.parse(require('fs').readFileSync('package.json','utf8')); if (p.license !== 'MIT') process.exit(1)"` が終了コード 0 で通ることを確認する
- [ ] 1.3 [verify] `LICENSE` が改変なしの標準 MIT License 本文と `Copyright (c) 2026 Takashi Fukaya` を持つこと、および `package.json` が有効な JSON で `"license": "MIT"` を持つことを検証し、`evidence/1.3/` に `README.md`・POSIX `sh` の `check.sh`・`result.txt`（末尾 `EXIT_CODE=<n>`）を作成する

## 2. README license section

- [ ] 2.1 ルートの `README.md` 末尾に英語の `## License` セクションを追加し、MIT License 採用の旨と `[LICENSE](LICENSE)` への相対リンクを記載する。リンク先ファイル `LICENSE` が実在することを確認する
- [ ] 2.2 [verify] `README.md` の `## License` セクションの文面・相対リンクの実在性に加え、`examples/*`・`skills/ddd-workflow/SKILL.md`・同梱 OpenSpec スキル群（`.agents/`・`.claude/`・`.github/`・`.hermes/` の `skills/openspec-*/SKILL.md`）に差分がないことをレビューし、`evidence/2.2/` に `README.md`・`review.md` を作成する

## 3. Issue record, roadmap, and GitHub Issue #30

- [ ] 3.1 `docs/issues/ISS-0030-CHORE.md` を更新する（`status: proposed`、`change: add-repository-license`、`## 未決` を `## パラメーター` に改名、パラメーター 1〜4 を `[x]` と決定値で記録し未選択選択肢は `[ ]` のまま保持、パラメーター 4 には `ai-ddd init` 対応は不要・別課題起票なしを明記、`期待する姿` から `examples/*` の条件付き記述を整理）。`grep -n '^## 未決' docs/issues/ISS-0030-CHORE.md` が 0 件であることを確認する
- [ ] 3.2 `node bin/ai-ddd.js roadmap --write --target .` で `docs/roadmap.md` / `docs/roadmap.ja.md` を再生成し、`node bin/ai-ddd.js roadmap --check --target .` が通ることを確認する
- [ ] 3.3 `gh issue edit 30` で GitHub Issue #30 の本文を `docs/issues/ISS-0030-CHORE.md` の本文（front-matter 除く）と同期する。`gh issue view 30 --json title,body` で反映を確認する
- [ ] 3.4 [verify] `node bin/ai-ddd.js roadmap --check --target .` が通り、GitHub Issue #30 のタイトル・本文が `docs/issues/ISS-0030-CHORE.md` と一致することを確認する。`evidence/3.4/` に `README.md`・`check.sh`・`result.txt`（および必要に応じて突合内容の `review.md`）を作成する

## 4. Integration

- [ ] 4.1 [verify] `openspec validate add-repository-license --strict`、`node bin/ai-ddd.js roadmap --check --target .`、`node bin/ai-ddd.js glossary --check --target .`、`npm run verify:examples`、`npm test`（ローカルに example 実行ランタイムが不足する場合は Node 単体テスト群を実行し不足環境と CI 補完を明記）、および `node bin/ai-ddd.js evidence --check --change add-repository-license` を実行し、`evidence/4.1/` に `README.md`・`check.sh`・`result.txt` を作成する

## Workflow follow-up

- 人間のレビューを経て `add-repository-license` を archive する（`evidence/` は変更せず保持する）。
- archive 後に `git fetch origin`、ベースブランチ同期、`node bin/ai-ddd.js roadmap --write --target .`、`node bin/ai-ddd.js roadmap --check --target . --base origin/master`、`npm test`、`npm run verify:examples` を実行する。
- マージ後に `gh repo view FukayaLearning/AI-DDD --json licenseInfo` で GitHub 上の `MIT` 自動認識を確認する。
