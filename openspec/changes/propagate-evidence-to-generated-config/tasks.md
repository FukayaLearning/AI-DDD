# Tasks

## 1. 生成 `config.yaml` の証跡規約

- [x] 1.1 `src/installer.js` の `buildOpenSpecConfig()` の `rules.tasks` と `operations.apply.guidance` に、ルート `openspec/config.yaml` と同じ `[verify]` / evidence 規約を追加し、一時プロジェクトで `ai-ddd init` を実行して生成 `config.yaml` に規約文字列が含まれ、`openspec instructions tasks` の `rules` に反映されることを確認する

## 2. 生成 `AGENTS.md` の証跡規約

- [x] 2.1 `buildAgentsMd()` に「Verification Evidence」節を追加し、`[verify]`、`evidence/<task-id>/`、README ラベル、`ai-ddd evidence --check` を記載する。生成 AGENTS.md に該当文言が含まれることを確認する

## 3. examples の同期と検証

- [x] 3.1 `examples/{typescript,python,go,rust}/openspec/config.yaml` を修正後の `buildOpenSpecConfig()` で再生成し、`npm run verify:examples` でドリフトがないことを確認する
- [ ] 3.2 [verify] `tests/cli.test.mjs` に、生成 `config.yaml` に evidence 規約が含まれること、生成 `AGENTS.md` に証跡節が含まれることを検査するテストを追加し、`npm test` の通過を確認する。証跡は `evidence/3.2/` に置く

## Workflow follow-up

- レビュー後に本変更をアーカイブし、`cli-installer` と `ddd-schema` の main specs に反映されたことを確認する。
