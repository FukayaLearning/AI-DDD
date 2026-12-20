<!-- ai-ddd-translation: source=../../proposal.md sha256=aee6637c9baf7d5a191df2e2f8487d62a182e9da5c710da69cd8605c7c4fbe5b locale=ja -->

# 提案
Issue: ISS-0022-FEATURE

## 理由
現行の `ai-ddd roadmap --check` は front-matter の値域と `change` ディレクトリが active または archive のどこかに存在するかどうかしか見ていない。そのため、`ready` 課題に決定前パラメーターが残っている状態、`proposed`/`review` 課題の変更が archive 済みの状態、`done` 課題の変更が active のまま残っている状態を検出できない。

## 変更内容
- `src/roadmap.js` の `checkRoadmap` を拡張し、以下を検証する:
  - `status: ready` の課題は `## Parameters` / `## パラメーター` セクションに未チェックの最上位パラメーター（`- [ ]` / `* [ ]`）が残っていないこと（ISS-0022-FEATURE#1 選択肢A）。
  - `status: proposed` / `review` の課題は archive ではなく **active** な変更を参照すること。
  - `status: done` の課題は空の `change` を許容し（ISS-0022-FEATURE#2 選択肢A）、非空の場合は **archive 済み** であること。
- 既存の stale な `ready` 課題を手動で移行する（ISS-0022-FEATURE#3 選択肢A）: 決定前パラメーターが残る課題は `status: hold` に移し、GitHub 上で決定済みのチェックボックスを同期する。
- `tests/roadmap.test.mjs` に新規検査の単体テストを追加する。
- `openspec/specs/issue-roadmap/spec.md` に差分仕様を同期する（`i18n/ja/` 翻訳含む）。

## 影響範囲
- `src/roadmap.js`
- `tests/roadmap.test.mjs`
- `docs/issues/ISS-*.md`、`docs/issues/ISS-*.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- `openspec/specs/issue-roadmap/spec.md`
- 決定済みパラメーター:
  - ISS-0022-FEATURE#1: 選択肢A（`ready` のみ検査する）
  - ISS-0022-FEATURE#2: 選択肢A（空の `change` の `done` を許容する）
  - ISS-0022-FEATURE#3: 選択肢A（stale status は手動で修正する）
