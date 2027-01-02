<!-- ai-ddd-translation: source=../../../../specs/change-evidence/spec.md sha256=513346701e749b6357c852b87ea35a5e5a518d203966ec5b9d5ce666af466dd6 locale=ja -->

## ADDED Requirements

### Requirement: Evidence freshness verification with exclusions and Allow-Modified
Git リポジトリ内では、`verifyEvidence` は各証跡 `README.md` の `Commit:` SHA が `HEAD` の祖先であること、および `Files:` の各パスが `isExcludedFromStaleness`（証跡・アーカイブ・翻訳/`i18n/`・`docs/roadmap*.md`・`tasks.md`・`docs/loops/**`・`docs/issues/*.md`）または `Allow-Modified:` に含まれない限りそのコミット以降変更されていないことを検査しなければならない（SHALL）。非 Git ディレクトリでは Git 鮮度検査をクリーンにスキップする（MUST）。

#### Scenario: Modified target file fails while excluded or allowed changes pass
- **GIVEN** Git リポジトリ内のコミットと `Files:` を参照する完了済み `[verify]` タスク
- **WHEN** `Allow-Modified:` なしで対象コードファイルが変更された場合と、翻訳・証跡または `Allow-Modified:` ファイルのみが変更された場合
- **THEN** 前者はタスク ID・ファイル・期待/実測コミットを伴い失敗し、後者は成功する

### Requirement: Active-change evidence index generation and validation
`generateEvidenceIndex` は各 `./<task-id>/README.md` へのリンクと列 `Task | Commit | Files | Evidence path | Result` を持つ `evidence/index.md` を出力しなければならない（SHALL）。`verifyEvidence` はアクティブ変更の完了済み `[verify]` タスクを網羅する `evidence/index.md` を必須とし、`openspec/changes/archive/` 配下は引き続き猶予・無視する（MUST）。

#### Scenario: Missing index fails on active change and passes after generation
- **GIVEN** `evidence/index.md` を持たない完了済み `[verify]` タスク付きアクティブ変更
- **WHEN** `generateEvidenceIndex` の前後で `verifyEvidence` を実行したとき
- **THEN** 生成前は失敗し、生成後は成功する

### Requirement: Opt-in evidence reproducibility execution
`verifyEvidence` に `reproduce: true` を渡した場合、リポジトリルートから各 `check.sh` を実行した終了コードと `result.txt` の `EXIT_CODE=<n>` を比較し、不一致時はタスク ID・スクリプトパス・期待値・実測値を報告して失敗しなければならない（SHALL）。不足している任意ツールチェーンは失敗させず理由をログ記録してスキップしなければならない（MUST）。

#### Scenario: Reproduce detects exit code mismatch and confirms matching script
- **GIVEN** 実行可能な `check.sh` と `EXIT_CODE=0` を記録した `result.txt`
- **WHEN** 一致するスクリプトと失敗するスクリプトに対して `reproduce: true` で実行したとき
- **THEN** 一致側は成功し、失敗側は期待値 `0` と非ゼロ実測値を報告して失敗する
