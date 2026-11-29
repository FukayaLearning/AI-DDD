# Tasks

## 1. Roadmap モジュール（`src/roadmap.js`）

- [x] 1.1 front-matter の最小パーサ（`key: value` スカラーのみ）と課題ID 解析（`ISS-\d{4}-(CHORE|FEATURE|HOTFIX)` および `ISS2-\d{4,}-(CHORE|FEATURE|HOTFIX)`）、ファイル名と `id` の一致検証を実装し、`tests/roadmap.test.mjs` に正常系・異常系の単体テストを追加して `tests/run-all.mjs` に組み込み、`node tests/roadmap.test.mjs` が通ることを確認する
- [x] 1.2 `docs/issues/` から `docs/roadmap.md`（英語）と `docs/roadmap.ja.md`（日本語）を生成するレンダラを実装する。列は `ID` / `Category` / `Title` / `Agreed` / `Change` / `Status` とし、`done` / `rejected` を除外する。front-matter の `title`（英語）と `title_ja`（日本語）を使い分け、単体テストで確認する
- [x] 1.3 `roadmap --check` の検査（ID 形式・重複・`status` / `category` の値域・`agreed` の日付形式・`proposed` 以降の `change` の存在・proposal の `Issue:` 行・既存 `REQ-` / `SCN-` / `UT-` / `IT-` との衝突・roadmap の鮮度）を実装し、単体テストで異常系を確認する
- [x] 1.4 [verify] `node tests/roadmap.test.mjs` を実行し、全ケースが通ることを確認する。`evidence/1.4/` に `README.md`・`check.sh`・`result.txt` を置く

## 2. CLI 統合（`src/cli.js`）

- [x] 2.1 `ai-ddd roadmap` サブコマンド（`--write` / `--check` / `--target <dir>` / `--json`）を `src/cli.js` に追加し、`printHelp()` に使用法を追記する。`tests/cli.test.mjs` に `roadmap --write` と `roadmap --check` のケースを追加して通ることを確認する
- [x] 2.2 `docs/issues/` が存在しないターゲットでは `roadmap --check` が終了コード 0 でスキップすることを、一時ディレクトリを使った CLI テストで確認する
- [x] 2.3 [verify] `node tests/cli.test.mjs` を実行し、roadmap サブコマンドの正常系・異常系・スキップが通ることを確認する。`evidence/2.3/` に `README.md`・`check.sh`・`result.txt` を置く

## 3. 文書と規約

- [x] 3.1 `README.md` に `ai-ddd roadmap --write` / `--check` の使用法と、`docs/issues/` と `docs/roadmap.md` の関係を追記し、記載どおりのコマンドが実行できることを確認する
- [ ] 3.2 `AGENTS.md` と `CLAUDE.md` に、課題ID の形式、`docs/issues/` の front-matter、合意の証跡（per-issue ファイルの追加コミット）、roadmap が生成物であることを追記する
- [ ] 3.3 本 change の `proposal.md` の `# Proposal` 直後に `Issue: ISS-0010-FEATURE` を追加する（検査は 4.5 で実施する）
- [ ] 3.4 [verify] 文書の整合をレビューし、`evidence/3.4/review.md` に観点・対象ファイル・期待・実測・判定を記録する

## 4. 既存課題の移行

- [ ] 4.1 `docs/issues/` を作成し、既存 8 件（#5〜#12）の per-issue ファイルを front-matter（`id` / `status` / `category` / `agreed` / `change` / `source` / `title` / `title_ja`）付きで追加する。本文は日本語、`title` は英語、`title_ja` は日本語とし、#10 は `status: proposed` / `change: roadmap-and-issue-ids`、他は `status: ready` / `change` 空とする。`ai-ddd roadmap --check --target .` が通ることを確認する
- [ ] 4.2 `ai-ddd roadmap --write --target .` で `docs/roadmap.md` と `docs/roadmap.ja.md` を生成し、`done` / `rejected` が出ていないことと、`--check` で鮮度が通ることを確認する
- [ ] 4.3 既存 7 件（#5〜#9, #11, #12）の Issue タイトルを新しい ID に更新する（#10 は更新済み）。`gh issue list` で全件のタイトルを確認する
- [ ] 4.4 `rank:critical` / `rank:high` / `rank:medium` / `rank:low` ラベルを作成し、`gh label list` で確認する
- [ ] 4.5 [verify] `ai-ddd roadmap --check --target .` を実行し、移行後の roadmap と課題ファイルが整合することを確認する。`evidence/4.5/` に `README.md`・`check.sh`・`result.txt` を置く

## 5. 統合検証

- [ ] 5.1 [verify] `npm test` と `npm run verify:examples` を実行し、全スイートが通ることを確認する。`evidence/5.1/` に `README.md`・`check.sh`・`result.txt` を置く
- [ ] 5.2 [verify] `openspec validate roadmap-and-issue-ids --strict` と `ai-ddd roadmap --check --target .` を実行し、仕様検証と roadmap 検査が通ることを確認する。`evidence/5.2/` に `README.md`・`check.sh`・`result.txt` を置く

## Workflow follow-up

- 人間のレビューを経て change を archive する。
- archive 後、`ai-ddd roadmap --check --target .` と `npm test` を再実行して結果を確認する。
