<!-- ai-ddd-translation: source=spec.md sha256=5de2cac98ce991808a70de224d833cb72c4421a4574194b62b7c5f4c90845094 locale=ja -->

# change-evidence 仕様

## 目的
OpenSpec 変更内の検証タスクが再現可能で監査可能な証跡を生成する方法と、変更をアーカイブする際にその証跡をそのまま保持する方法を定義する。

## 要件

### Requirement: Verification tasks carry evidence files
`tasks.md` で `[verify]` とマークされたタスクは、`openspec/changes/<change>/evidence/<task-id>/` に `README.md` と、（`check.sh` および `result.txt`）または `review.md` のいずれかを保持しなければならない（SHALL）。

#### Scenario: Executable verification has script and result
- **GIVEN** 受け入れ条件が実行可能コマンドである完了済み `[verify]` タスク
- **WHEN** 証跡ディレクトリを検査する
- **THEN** `README.md`、`check.sh`、`result.txt` が存在する

#### Scenario: Context verification has review
- **GIVEN** 受け入れ条件が意味レビューを要する完了済み `[verify]` タスク
- **WHEN** 証跡ディレクトリを検査する
- **THEN** `README.md` と `review.md` が存在する

### Requirement: Evidence README records task provenance
`README.md` は `Task:`、`Commit:`、`Files:`、`Result:` のラベルを用いて、タスク ID、タスクコミット、検査対象ファイル、実行コマンド、終了コード、結果要約、および合否判定を記録しなければならない（SHALL）。

#### Scenario: README identifies task commit and files
- **GIVEN** `tasks.md` で `[x]` になっている `[verify]` タスク
- **WHEN** `README.md` を検査する
- **THEN** 必須ラベルのもとにタスクコミット、検査対象ファイル、合否結果が記載されている

### Requirement: Executable evidence is reproducible
`check.sh` はリポジトリルートから実行でき、リポジトリ相対パスを使用し、決定論的であり、失敗時に非ゼロで終了する POSIX シェルスクリプトとしなければならない（SHALL）。`result.txt` は stdout/stderr と最終行の `EXIT_CODE=<n>` を記録しなければならない（SHALL）。

#### Scenario: Rerunning check.sh reproduces the result
- **GIVEN** `check.sh` と `result.txt` を持つ証跡ディレクトリ
- **WHEN** リポジトリルートから `check.sh` を実行する
- **THEN** 同じ検査を実行し、`result.txt` に記録されたのと同じ合否結果を返す

### Requirement: Context evidence records viewpoints per file
意味検査では、`review.md` は各観点、検査対象ファイル、期待結果、実測結果、合否判定、および使用した再現可能な `grep`/正規表現コマンドを列挙しなければならない（SHALL）。

#### Scenario: Review lists per-file observations
- **GIVEN** 複数ファイルを対象とする文脈検証
- **WHEN** `review.md` を検査する
- **THEN** 各観点に検査対象ファイルごとの行があり、期待結果・実測結果・合否が記録されている

### Requirement: Evidence survives archiving unchanged
`openspec archive` は変更の `evidence/` ディレクトリを、書き換え・翻訳・削除せずに他の変更アーティファクトと一緒にアーカイブへ移動しなければならない（SHALL）。

#### Scenario: Archived change retains evidence
- **GIVEN** `evidence/` を持つ変更をアーカイブする
- **WHEN** アーカイブディレクトリを検査する
- **THEN** 同じタスクディレクトリとファイルを含む `evidence/` が存在し、証跡ファイルの翻訳や削除は行われていない

### Requirement: Evidence index summarizes all verification tasks
各変更は、レビュワーが全タスクディレクトリを開かずに変更を監査できるよう、すべての `[verify]` タスクについてタスクコミット、検査対象ファイル、証跡パス、および結果を一覧化した `evidence/index.md` を提供しなければならない（SHALL）。

#### Scenario: Index covers every verification task
- **GIVEN** 複数の `[verify]` タスクを持つ変更
- **WHEN** `evidence/index.md` を検査する
- **THEN** すべての `[verify]` タスク ID がコミット・ファイル・証跡パス・合否結果とともにちょうど 1 回ずつ現れる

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
