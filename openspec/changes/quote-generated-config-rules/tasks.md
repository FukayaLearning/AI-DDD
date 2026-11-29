# Tasks

## 1. 生成 config の YAML 安全性

- [x] 1.1 `src/installer.js` の `buildOpenSpecConfig()` で `rules` 配下の全スカラーを YAML 安全なクォート済み文字列として出力し、一時プロジェクトで `ai-ddd init` → `openspec new change` を実行して「Rules for 'tasks' must be an array of strings」警告が出ず、`openspec instructions tasks` の `rules` に TDD 順序規約が含まれることを確認する

## 2. examples と検証

- [x] 2.1 `examples/{typescript,python,go,rust}/openspec/config.yaml` を修正後の `buildOpenSpecConfig()` で再生成し、各サンプルで同警告が出ないことを確認する
- [x] 2.2 `scripts/check-drift.mjs` に、各サンプルの `openspec/config.yaml` の `rules` スカラーがクォート済みであることの検査を追加し、`npm run verify:examples` で検出できることを確認する
- [ ] 2.3 [verify] 生成 `config.yaml` の `rules.tasks` が文字列配列として解析されることを検査するテストを `tests/` に追加し、`npm test` の通過を確認する。証跡は `evidence/2.3/` に置く

## Workflow follow-up

- レビュー後に本変更をアーカイブし、`cli-installer` の main spec に反映されたことを確認する。
