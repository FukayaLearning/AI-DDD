<!-- ai-ddd-translation: source=../../../../specs/pr-scope-check/spec.md sha256=84bb2f38b02217606e474e533fe8c4720fb2ca43def04414b5318da8500523be locale=ja -->

# 仕様デルタ

## 目的

外部 API に依存せずローカルの git 差分から `1 PR = 1 変更` 方針を強制し、プルリクエストのレビュー負荷閾値を機械的に可視化する。

## ADDED Requirements

### Requirement: Single-change scope enforcement
`ai-ddd pr-scope` はローカルの `git diff --numstat -z <base>...HEAD` 出力を解析し、`openspec/changes/<name>/` および `openspec/changes/archive/<entry>/` 配下で変更された一意な OpenSpec 変更を特定しなければならない（MUST）。2 件以上の異なる変更が修正されている場合、有効な例外が与えられない限り終了コード 1 で失敗し `[Multiple Changes]` を報告しなければならない（MUST）。

#### Scenario: Single active change passes
- **GIVEN** 1 つの active な OpenSpec 変更配下のファイルのみを変更するブランチ
- **WHEN** `ai-ddd pr-scope --target <dir> --base <ref>` を実行する
- **THEN** 終了コード 0 で終了し、PASS サマリーを出力する

#### Scenario: Two distinct changes fail without exception
- **GIVEN** 2 つの異なる active または archive 済み OpenSpec 変更を修正するブランチ
- **WHEN** `ai-ddd pr-scope --target <dir> --base <ref>` を実行する
- **THEN** 終了コード 1 で失敗し、`[Multiple Changes]` を報告する

### Requirement: Accurate path handling for renames, archives, and non-ASCII names
`ai-ddd pr-scope` は NUL 区切りのローカル git 差分出力を用いて、リネーム・移動ファイルおよび非 ASCII ファイル名を正確に扱わなければならない（MUST）。異なる変更間や外部から変更ディレクトリ内へのファイル移動は両端のパスを数えなければならず（MUST）、単一変更のアーカイブ移動（`openspec/changes/<name>/` から `openspec/changes/archive/YYYY-MM-DD-<name>/`）は 1 変更に正規化しなければならない（MUST）。

#### Scenario: Cross-change rename is detected as multiple changes
- **GIVEN** `openspec/changes/alpha/` から `openspec/changes/beta/` へ移動されたファイル
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** `alpha` と `beta` の双方が検出され、`[Multiple Changes]` で失敗する

#### Scenario: Single-change archive move counts as one change
- **GIVEN** `openspec/changes/foo/` を `openspec/changes/archive/2026-12-28-foo/` へ移動するブランチ
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 1 変更（`archive/2026-12-28-foo`）として報告され成功する

#### Scenario: Non-ASCII filenames under two changes are detected
- **GIVEN** 既定の git パスクォートが有効な状態で 2 つの変更配下に追加された非 ASCII ファイル名
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 両方の変更が検出され、`[Multiple Changes]` で失敗する

### Requirement: Multi-change exception via label and PR body reason
複数変更の修正は、`--allow-multiple`（`review:exception` ラベルに対応）と、空でない非プレースホルダーの例外理由（`--exception-reason` または `## Exception Reason` / `## 例外理由` / `Exception-Reason:` を読む `--pr-body-file` 経由）の双方が与えられた場合のみ許可されなければならない（MUST）。許可された場合は `[Multiple Changes Exception]` 警告付きで成功しなければならない（MUST）。

#### Scenario: Label without documented reason still fails
- **GIVEN** 2 変更を修正するブランチと、`--allow-multiple` および `## Exception Reason` 配下に HTML コメントまたは `N/A` のみを含む PR 本文
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 1 で失敗し、`[Multiple Changes]` を報告する

#### Scenario: Label with documented PR body reason passes with warning
- **GIVEN** 2 変更を修正するブランチと、`--allow-multiple` および `## Exception Reason` 配下に非プレースホルダーの理由を含む PR 本文
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 0 で終了し、`[Multiple Changes Exception]` を出力する

### Requirement: Review-load size warning thresholds and validation
`ai-ddd pr-scope` は既定値として変更ファイル数 `50` および追加・削除行数の合計 `2000`（バイナリの `-` 件数は除外）を用い、いずれかの閾値超過時に失敗させず `[PR Size Warning]` を出力しなければならず（MUST）、非整数・負数・空文字・非数値の `--max-files` / `--max-lines` 値を終了コード 1 で拒否しなければならない（MUST）。

#### Scenario: Exceeding file or line thresholds emits warnings
- **GIVEN** 変更ファイル数 `51` および変更行数 `2100` の単一変更差分
- **WHEN** 既定閾値で `ai-ddd pr-scope` を実行する
- **THEN** 終了コード 0 で終了し、ファイル数・行数の双方に対して `[PR Size Warning]` を出力する

#### Scenario: Invalid threshold flag is rejected
- **GIVEN** `--max-files abc` または `--max-lines -1`
- **WHEN** `ai-ddd pr-scope` を実行する
- **THEN** 警告を無効化せず、終了コード 1 で無効な閾値メッセージを報告する
