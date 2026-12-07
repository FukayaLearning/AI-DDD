# Tasks

## 1. Glossary documents

- [x] 1.1 `docs/glossary.md` を作成する。冒頭で 2 層モデル（メタ用語層と BC ドメイン用語層）を説明し、「Platform Meta Terms」「DDD Strategic Terms」「DDD Tactical Terms」「Tools and Agents」の節を持つ。各節の用語表はヘッダ第 1 列を `Term ID` とし、少なくとも `USDM`・`Request`・`Issue`・`Requirement Specification`・`Design` を含める。ドメイン固有名詞を載せず、UL と `examples/*/docs/domain/ubiquitous-language.md` へ相対リンクで参照する。`grep -c '^| Term ID' docs/glossary.md` と必須用語ID の grep で存在を確認する
- [x] 1.2 `docs/glossary.ja.md` を作成し、英語版と同じ `Term ID` 集合で日本語名と定義を記載する。`node bin/ai-ddd.js i18n stamp --target . docs/glossary.ja.md` で `ai-ddd-translation` ヘッダを付与し、先頭行に `source=glossary.md`・`locale=ja` が入ることを確認する
- [x] 1.3 [verify] 用語集の内容を Issue #5 の決定（収録範囲 C、ドメイン語を載せない A）と UL 境界に照らしてレビューし、`evidence/1.3/review.md` に観点・対象ファイル・期待・実測・判定を記録する

## 2. Glossary check module

- [x] 2.1 `src/glossary.js` を実装する。`docs/glossary.md` の不在時スキップ、`Term ID` 表の解析、必須用語ID の検査、`docs/glossary.ja.md` の存在と `ai-ddd-translation` ヘッダ（`source` / `sha256` / `locale=ja`）の検査、英語版と日本語版の用語ID 集合の一致、相対リンクのファイル存在と `#anchor` の見出し解決（GitHub 互換スラッグ、外部 URL は対象外）を行う。`tests/glossary.test.mjs` に正常系・欠落・陳腐化・リンク切れ・用語ID 不一致・スキップのケースを追加し、`tests/run-all.mjs` に組み込む。`node tests/glossary.test.mjs` が通ることを確認する
- [x] 2.2 [verify] `node tests/glossary.test.mjs` を実行し、全ケースが通ることを確認する。`evidence/2.2/` に `README.md`・`check.sh`・`result.txt` を置く

## 3. CLI integration

- [x] 3.1 `src/cli.js` に `glossary` サブコマンド（`--check` 既定、`--target <dir>`、`--json`）を追加し、`printHelp()` に使用法を追記する。`tests/cli.test.mjs` に正常系・スキップ・JSON 出力のケースを追加し、`node tests/cli.test.mjs` が通ることを確認する
- [x] 3.2 [verify] `node tests/cli.test.mjs` と `node bin/ai-ddd.js glossary --check --target .` を実行し、正常系・スキップ・JSON が通ることを確認する。`evidence/3.2/` に `README.md`・`check.sh`・`result.txt` を置く

## 4. Discoverability

- [x] 4.1 `README.md` に用語集への参照を追加し、`AGENTS.md` と `CLAUDE.md` に「用語確認はまず `docs/glossary.md` を参照する」旨を追記する。記載した相対リンクが実在することを `node bin/ai-ddd.js glossary --check --target .` で確認する
- [x] 4.2 [verify] 文書の参照と表現をレビューし、`evidence/4.2/review.md` に観点・対象ファイル・期待・実測・判定を記録する

## 5. CI gate

- [x] 5.1 `.github/workflows/pr-check.yml` の roadmap 検査の後に `node bin/ai-ddd.js glossary --check --target .` を追加する。ワークフロー内のステップ名とコマンドを grep で確認する
- [x] 5.2 [verify] `node bin/ai-ddd.js glossary --check --target .` と `--json` を実行し、成功と JSON 出力を確認する。`evidence/5.2/` に `README.md`・`check.sh`・`result.txt` を置く

## 6. Issue record and roadmap

- [x] 6.1 `docs/issues/ISS-0005-CHORE.md` を `status: proposed` / `change: project-glossary` に更新し、GitHub Issue #5 本文で人間が決定済みの未決 1〜3（C / A / B）を `## 決定事項` に `[x]` で記録する。決定済みの項目は未決から外し、未決には残さない。front-matter の `change` が `project-glossary` と一致することを確認する
- [x] 6.2 `node bin/ai-ddd.js roadmap --write --target .` で `docs/roadmap.md` と `docs/roadmap.ja.md` を再生成し、`node bin/ai-ddd.js roadmap --check --target .` が通ることを確認する
- [x] 6.3 [verify] `node bin/ai-ddd.js roadmap --check --target .` を実行し、課題ファイル・roadmap・proposal の `Issue:` 行が整合することを確認する。`evidence/6.3/` に `README.md`・`check.sh`・`result.txt` を置く
- [x] 6.4 GitHub Issue #5 は決定の原典として現状維持し、外向きの本文更新は行わない。pre-issue に決定事項を記録済みであることを確認し、`gh issue view 5 --json body` で GitHub 本文に決定が残っていることを確認する

## 7. Integration

- [x] 7.1 [verify] `npm test` と `npm run verify:examples` を実行し、全スイートが通ることを確認する。`evidence/7.1/` に `README.md`・`check.sh`・`result.txt` を置く
- [x] 7.2 [verify] `openspec validate project-glossary --strict`、`node bin/ai-ddd.js glossary --check --target .`、`node bin/ai-ddd.js roadmap --check --target .` を実行し、仕様検証と検査が通ることを確認する。`evidence/7.2/` に `README.md`・`check.sh`・`result.txt` を置く

## Workflow follow-up

- 人間のレビューを経て change を archive する。
- archive 後、`node bin/ai-ddd.js glossary --check --target .`、`node bin/ai-ddd.js roadmap --check --target .`、`npm test` を再実行する。
- `evidence/` は archive 時も変更しない。
