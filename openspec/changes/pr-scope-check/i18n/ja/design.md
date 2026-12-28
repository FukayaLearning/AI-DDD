<!-- ai-ddd-translation: source=../../design.md sha256=0e3a20740819d3937fb96eb69361bcb48035b889429602af3e7dc9781deaf66e locale=ja -->

# 設計

## `src/pr-scope.js` モジュール
- 既定値: `DEFAULT_MAX_FILES = 50`、`DEFAULT_MAX_LINES = 2000`（ISS-0025-FEATURE#1 選択肢A）。
- `validateThreshold(value, name)`: `maxFiles` と `maxLines` が非負の有限安全整数であることを検証する（`NaN`、空文字、負数、`Infinity`、小数を拒否）。
- `extractChangesFromPaths(paths)`: `openspec/changes/<name>/...` および `openspec/changes/archive/<entry>/...` から重複を除いた変更名を抽出する。同一変更の active `<name>` と archive `archive/(?:YYYY-MM-DD-)?<name>` が同時に現れた場合はアーカイブ側へ集約し、単一変更のアーカイブ移動を 1 変更として扱う（異なる 2 変更や 2 つのアーカイブディレクトリは引き続き失敗）。
- `parseNumstat(output)`:
  - 主経路（`git diff --numstat -z <base>...HEAD` の NUL 区切り出力）: 変更ファイル数を 1 回カウントし、追加・削除行数を集計し（バイナリ `-` 行は除外）、クォートされない非 ASCII パスを保持したまま、リネーム/コピー行（`<add>\t<del>\t\0<old>\0<new>\0`）から移動前後の両パスを抽出する。
  - 改行区切りフォールバック: `expandGitRenamePath()` で `{old => new}` および `old => new` 形式を展開し、ファイル数は 1 回カウントする。
- `extractExceptionReasonFromPrBody(body)`: HTML コメントを除去し、`## Exception Reason` / `## Multiple Changes Exception` / `## 例外理由` セクションまたは `Exception-Reason:` / `review:exception reason:` / `例外理由:` 行から理由を抽出し、プレースホルダー（`none`, `n/a`, `na`, `-`, `tbd`, `なし`, `該当なし`, `特になし`）を拒否する。
- `evaluatePrScope(...)`:
  - 決定論的テストのための純粋関数。`validateThreshold` で `maxFiles` と `maxLines` を検証する。
  - `changes.length > 1` かつ `allowMultiple && exceptionReason.trim()` でない場合に `[Multiple Changes]` エラーを返す（ISS-0025-FEATURE#2 選択肢B）。
  - `files > maxFiles` または `addedLines + deletedLines > maxLines` の場合に `[PR Size Warning]` を返す。
- `analyzePrScope(...)`: 先に閾値を検証し、ローカルの `git diff --numstat -z <base>...HEAD` を実行して（ISS-0025-FEATURE#3 選択肢A）`evaluatePrScope` を呼び出す。

## CLI サブコマンド `ai-ddd pr-scope`
- フラグ: `--target <dir>`、`--base <ref>`（既定 `origin/master`）、`--max-files <n>`、`--max-lines <n>`、`--allow-multiple`、`--exception-reason <text>`、`--pr-body-file <file>`、`--json`。
- `--max-files` / `--max-lines` は `Number(...)` で強制変換せず生文字列のまま検証し、不正値は終了コード 1 で拒否する。
- `--exception-reason` が未指定または空白で `--pr-body-file` が指定されている場合、`extractExceptionReasonFromPrBody` で理由を抽出する。

## CI ゲートとドキュメント
- `.github/workflows/pr-check.yml`: `[opened, synchronize, reopened, labeled, unlabeled, edited]` をトリガーにし、`ai-ddd pr-scope --target . --base "origin/${{ github.base_ref }}" --pr-body-file "$RUNNER_TEMP/pr-body.md"` を実行する（`review:exception` ラベル付与時のみ `--allow-multiple` を付加）。
- `AGENTS.md`、`AGENTS.ja.md`、`CLAUDE.md`、`CLAUDE.ja.md`、`.github/pull_request_template.md`、`README.md`、`README.ja.md`: `1 PR = 1 変更`、`ai-ddd pr-scope`、閾値（`50 files / 2000 lines`）、`review:exception` + `## Exception Reason` の手順を記載する。
