# Proposal

## Why

`strengthen-ddd-model-integrity` で導入した検証証跡（`[verify]` / `evidence/<task-id>/`）規約は、ルート `openspec/config.yaml`・`ddd-driven` schema・`ddd-workflow` スキルには反映済みだが、`ai-ddd init` が生成する製品プロジェクトの `openspec/config.yaml` と `AGENTS.md` には反映されていない。そのため製品利用者は証跡規約を受け取れず、`ai-ddd evidence --check` を導入しても生成直後のプロジェクトでは規約が実効しない。

（YAML クォート不備による `rules.tasks` 無視の問題は hotfix #4 で解消済み。本変更は証跡規約の生成側への反映に限定する。）

## What Changes

- `ai-ddd init` が生成する `openspec/config.yaml` の `rules.tasks` と `operations.apply.guidance` に、ルートと同じ `[verify]` / evidence 規約（README ラベル、`check.sh` + `result.txt` または `review.md`、タスクコミット同梱、アーカイブ保持）を追加する。
- `ai-ddd init` が生成する `AGENTS.md` に「Verification Evidence」節を追加し、`[verify]`、`evidence/<task-id>/`、README ラベル、`ai-ddd evidence --check` を記載する。
- `examples/{typescript,python,go,rust}/openspec/config.yaml` を再生成し、evidence 規約を反映する（`npm run verify:examples` のドリフト検査対象）。
- 生成 `config.yaml` に evidence 規約が含まれること、生成 `AGENTS.md` に証跡節が含まれることを検査するテストを追加する。

## Capabilities

### New Capabilities

（なし）

### Modified Capabilities

- `cli-installer`: `ai-ddd init` が生成する `openspec/config.yaml` と `AGENTS.md` に `[verify]` / evidence 規約を含める要件を追加する。
- `ddd-schema`: `ai-ddd init` 生成プロジェクトの `openspec/config.yaml` と `AGENTS.md` が、ルートの証跡規約を同一内容で受け取ることを要件化する。

## Impact

- `src/installer.js`（`buildOpenSpecConfig`、`buildAgentsMd`）
- `examples/{typescript,python,go,rust}/openspec/config.yaml`
- `tests/cli.test.mjs`（生成内容の検査追加）
