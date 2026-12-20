<!-- ai-ddd-translation: source=../../../../specs/issue-roadmap/spec.md sha256=c56a73a3833b2d024c116ab4991a7339a52836a6a73c08bd5202ac054bd76bc9 locale=ja -->

## MODIFIED Requirements

### Requirement: Per-issue files are the source of truth
合意済み課題は `docs/issues/ISS-<NNNN>-<TYPE>.md` に 1 課題 1 ファイルで記録 MUST する。ディレクトリはフラットとし、パスを移動してはならない。各基調ファイルは必須 YAML front-matter を持ち、派生言語ファイル（例: `ISS-<NNNN>-<TYPE>.ja.md`）は front-matter を重複させず 1 行目に `ai-ddd-translation` ヘッダを持た MUST する。

#### Scenario: Agreed issue is recorded as one file
- **GIVEN** 人間が `ISS-0010-FEATURE` の着手を指示した
- **WHEN** 課題をリポジトリに記録する
- **THEN** 英語本文と必須 front-matter を持つ `docs/issues/ISS-0010-FEATURE.md` が追加される

#### Scenario: Status change edits only that issue's file
- **GIVEN** `ISS-0010-FEATURE.md` の `status` が `ready`
- **WHEN** 変更を提案して `proposed` に進める
- **THEN** 当該ファイルの `status`（と `change`）のみを更新し、`.ja.md` があれば再スタンプする

#### Scenario: Derived issue sibling is ignored by roadmap loader
- **GIVEN** `docs/issues/` に `ISS-0011-CHORE.md` と `ISS-0011-CHORE.ja.md` がある
- **WHEN** `ai-ddd roadmap --check --target .` を実行する
- **THEN** `loadIssueFiles` は `ISS-0011-CHORE.ja.md` をスキップし、基調ファイルのみを検証する

### Requirement: Roadmap is generated from issue files
`docs/roadmap.md`（英語基調）と `docs/roadmap.ja.md` は `docs/issues/` から生成 MUST する。列は `ID`, `Category`, `Title`, `Agreed`, `Change`, `Status`。`done` / `rejected` は出力してはならない。

#### Scenario: Roadmap lists active issues only
- **GIVEN** `docs/issues/` に `ready`, `proposed`, `done` がある
- **WHEN** `ai-ddd roadmap --write --target <dir>` を実行する
- **THEN** `ready` と `proposed` のみが出力され、`done` は省略される
