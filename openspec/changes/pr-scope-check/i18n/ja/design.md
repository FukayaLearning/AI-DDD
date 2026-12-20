<!-- ai-ddd-translation: source=../../design.md sha256=ae8b49b5537005d5153f27a38ebe4a1cf1203708a8cfaa740ab3e8e587a61628 locale=ja -->

# 設計

## `src/pr-scope.js` モジュール
- 既定値: `DEFAULT_MAX_FILES = 50`、`DEFAULT_MAX_LINES = 2000`（ISS-0025-FEATURE#1 選択肢A）。
- `extractChangesFromPaths(paths)`: `openspec/changes/<name>/...` および `openspec/changes/archive/<name>/...` から重複を除いた変更名を抽出する。
- `parseNumstat(output)`: `git diff --numstat <base>...HEAD` の追加・削除行数を集計し（バイナリ `-` 行は除外）、変更ファイル数を数える（ISS-0025-FEATURE#3 選択肢A）。
- `evaluatePrScope(...)`:
  - 決定論的テストのための純粋関数。
  - `changes.length > 1` かつ `allowMultiple && exceptionReason.trim()` でない場合に `[Multiple Changes]` エラーを返す（ISS-0025-FEATURE#2 選択肢B）。
  - `files > maxFiles` または `addedLines + deletedLines > maxLines` の場合に `[PR Size Warning]` を返す。
- `analyzePrScope(...)`: ローカルの `git diff --numstat <base>...HEAD` を実行して `evaluatePrScope` を呼び出す。

## CLI サブコマンド `ai-ddd pr-scope`
- フラグ: `--target <dir>`、`--base <ref>`（既定 `origin/master`）、`--max-files <n>`、`--max-lines <n>`、`--allow-multiple`、`--exception-reason <text>`、`--json`。
