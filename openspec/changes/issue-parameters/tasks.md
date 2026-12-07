# Tasks

## 1. Issue rules document

- [x] 1.1 `docs/issue-rules.md` を更新する。`## 未決` と `## 決定事項` を `## パラメーター` に統合し、パラメーター行に決定値を書く形式（`* [x] 1. <名前>: <決定値>（選択肢X）`）を定義する。§2・§3・§7 の「未決」表現も「パラメーター」に更新する。`grep -n '未決\|決定事項' docs/issue-rules.md` で意図しない残存がないことを確認する
- [x] 1.2 [verify] 規約文書の見出し・形式・禁止事項が一貫していることをレビューし、`evidence/1.2/review.md` に観点・対象ファイル・期待・実測・判定を記録する

## 2. Pre-issue files

- [ ] 2.1 `docs/issues/*.md` の `## 未決` / `## 決定事項` を `## パラメーター` に統合する。選択肢・推奨・備考と `[x]` の状態を保持し、決定済みのパラメーター行には決定値を明記する。`grep -rn '^## 未決\|^## 決定事項' docs/issues` が 0 件であることを確認する
- [ ] 2.2 `ISS-0022-FEATURE` の `title` / `title_ja` / 本文の「未決」を「パラメーター」に更新する。`grep -n '未決' docs/issues/ISS-0022-FEATURE.md` が 0 件であることを確認する
- [ ] 2.3 [verify] 全 pre-issue の内容が欠落なく移行され、パラメーター形式が揃っていることをレビューし、`evidence/2.3/review.md` に記録する

## 3. Agent rules and README

- [ ] 3.1 `AGENTS.md` / `CLAUDE.md` / `README.md` の「未決」表現を「パラメーター」に更新する。`diff AGENTS.md CLAUDE.md` が空であり、`grep -n '未決' AGENTS.md CLAUDE.md README.md` が 0 件であることを確認する
- [ ] 3.2 [verify] 文書の参照と表現をレビューし、`evidence/3.2/review.md` に記録する

## 4. Roadmap and GitHub Issue #27

- [ ] 4.1 `node bin/ai-ddd.js roadmap --write --target .` で `docs/roadmap.md` / `docs/roadmap.ja.md` を再生成し、`node bin/ai-ddd.js roadmap --check --target .` が通ることを確認する
- [ ] 4.2 [verify] `node bin/ai-ddd.js roadmap --check --target .` を実行し、roadmap と課題ファイルが整合することを確認する。`evidence/4.2/` に `README.md`・`check.sh`・`result.txt` を置く
- [ ] 4.3 [verify] GitHub Issue #27 のタイトル・本文が pre-issue の `ISS-0027-CHORE` と一致することを `gh issue view 27 --json title,body` で確認する。`evidence/4.3/review.md` に記録する

## 5. Integration

- [ ] 5.1 [verify] `openspec validate issue-parameters --strict`、`node bin/ai-ddd.js roadmap --check --target .`、`npm test` を実行し、仕様検証・roadmap・既存テストが通ることを確認する。`evidence/5.1/` に `README.md`・`check.sh`・`result.txt` を置く
- [ ] 5.2 [verify] `grep -rn '未決'` で残存箇所を監査し、archive 済み change と意図した履歴以外に残っていないことを確認する。`evidence/5.2/review.md` に記録する

## Workflow follow-up

- 人間のレビューを経て change を archive する。
- 既存 GitHub Issue 本文の `## 未決` → `## パラメーター` 同期は外向き変更のため、人間の確認後に `gh issue edit` で実施する。
- archive 後、`node bin/ai-ddd.js roadmap --check --target .` と `npm test` を再実行する。
- `evidence/` は archive 時も変更しない。
