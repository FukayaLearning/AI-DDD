# Proposal

## Why

`ai-ddd init` が生成する `openspec/config.yaml` の `rules.tasks[0]` が、クォートされていない `:` を含むため YAML パーサがマッピングと解釈し、`openspec` CLI は `tasks` の artifact rules を**丸ごと無視**する（`openspec new change` 実行時に「Rules for 'tasks' must be an array of strings」警告が出る）。

この問題は PR #1（`strengthen-engineering-governance`）で `buildOpenSpecConfig()` が導入された時点で master に混入しており、DDD の TDD 順序規約が生成プロジェクトで実効していない実害がある。master にマージ済みのため hotfix として修正する。

## What Changes

- `src/installer.js` の `buildOpenSpecConfig()` で、`rules` 配下の全スカラーを YAML 安全なクォート済み文字列として出力する。
- `examples/{typescript,python,go,rust}/openspec/config.yaml` を修正後の生成関数で再生成し、クォート状態を揃える。
- 生成 `config.yaml` の `rules.tasks` が文字列配列として解析されることを検査するテストを追加する。
- `scripts/check-drift.mjs` の対象に、各サンプルの `openspec/config.yaml` の `rules` がクォート済みであることの検査を追加する（再発防止）。

## Capabilities

### New Capabilities

（なし）

### Modified Capabilities

- `cli-installer`: `ai-ddd init` が生成する `openspec/config.yaml` の `rules` を YAML 安全な文字列で出力し、`rules.tasks` が文字列配列として解析されることを要件化する。

## Impact

- `src/installer.js`（`buildOpenSpecConfig`）
- `examples/{typescript,python,go,rust}/openspec/config.yaml`
- `tests/cli.test.mjs` または `tests/governance.test.mjs`
- `scripts/check-drift.mjs`
