<!-- ai-ddd-translation: source=../../proposal.md sha256=f8226443a44e284acf77b5351d417629fe53e34f0071de300fc19bb2d5feb48f locale=ja -->

# 提案
Issue: ISS-0025-FEATURE

## 理由
「1 PR = 1 変更」はリポジトリ方針だが、複数の OpenSpec 変更に触れる PR やレビュー負荷閾値（ファイル数・行数）を超える PR を CI で機械検出できていない。

## 変更内容
- `src/pr-scope.js` を追加し、ローカルの `git diff --numstat -z` を用いて `analyzePrScope` を実装する（ISS-0025-FEATURE#3 選択肢A）。NUL 区切りでのリネーム・非 ASCII パス対応、単一変更のアーカイブ正規化、厳密な閾値検証（`validateThreshold`）、PR 本文からの例外理由抽出（`extractExceptionReasonFromPrBody`）を含む。
- `review:exception` ラベルと空でない非プレースホルダーの理由の双方がない限り、2 つ以上の active/archive 済み OpenSpec 変更を含む PR を失敗させる（ISS-0025-FEATURE#2 選択肢B）。
- 変更ファイル数が `50` または追加・削除行数の合計が `2000` を超えた場合に警告する（ISS-0025-FEATURE#1 選択肢A）。
- `src/cli.js` に CLI サブコマンド `ai-ddd pr-scope [--target <dir>] [--base <ref>] [--max-files <n>] [--max-lines <n>] [--allow-multiple] [--exception-reason <text>] [--pr-body-file <file>] [--json]` を追加する。
- `.github/workflows/pr-check.yml` で PR イベント（`opened`, `synchronize`, `reopened`, `labeled`, `unlabeled`, `edited`）時に `ai-ddd pr-scope` を実行し、`review:exception` ラベルと PR 本文の例外理由を連携させる。
- `AGENTS.md`、`AGENTS.ja.md`、`CLAUDE.md`、`CLAUDE.ja.md`、`.github/pull_request_template.md`、`README.md`、`README.ja.md` に `1 PR = 1 変更`、`ai-ddd pr-scope`、閾値（`50 files / 2000 lines`）、および `review:exception` + PR 本文の例外手続きを明記する。
- `tests/pr-scope.test.mjs` に単体・一時 Git リポジトリ・CLI テストを追加し、`tests/run-all.mjs` に組み込む。

## 影響範囲
- `openspec/specs/pr-scope-check/spec.md`、`openspec/specs/pr-scope-check/spec.ja.md`（新規）
- `openspec/specs/pre-review-sync/spec.md`、`openspec/specs/pre-review-sync/spec.ja.md`
- `src/pr-scope.js`（新規）
- `src/cli.js`
- `.github/workflows/pr-check.yml`
- `AGENTS.md`、`AGENTS.ja.md`、`CLAUDE.md`、`CLAUDE.ja.md`、`.github/pull_request_template.md`、`README.md`、`README.ja.md`
- `tests/pr-scope.test.mjs`（新規）、`tests/run-all.mjs`
- `docs/issues/ISS-0025-FEATURE.md`、`docs/issues/ISS-0025-FEATURE.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- 決定済みパラメーター:
  - ISS-0025-FEATURE#1: 選択肢A（50 files / 2000 lines）
  - ISS-0025-FEATURE#2: 選択肢B（PR 本文に理由を記載し、`review:exception` ラベルで許可する）
  - ISS-0025-FEATURE#3: 選択肢A（ローカルの `git diff` で判定する）
