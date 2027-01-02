<!-- ai-ddd-translation: source=spec.md sha256=9846d9cff01d0808ce2df9dd97e8b4fcb70f3811244f6194904a43d001dcf7dd locale=ja -->

# issue-roadmap 仕様

## 目的

合意済みの課題をリポジトリ内の 1 課題 1 ファイルで記録し、課題ID・状態・対応変更を機械検証可能にするとともに、そこから roadmap を生成して人間が優先順位と進捗を把握できるようにする。

## 要件

### Requirement: Issue identifier format
課題ID は `ISS-<NNNN>-<TYPE>` 形式でなければならない（MUST）。`NNNN` は GitHub Issue 番号のゼロ埋め 4 桁、`TYPE` は `CHORE` / `FEATURE` / `HOTFIX` のいずれかでなければならない（MUST）。`TYPE` は Issue 起票時に付与し、以後変更してはならない（MUST NOT）。Issue 番号が 9999 を超える場合は `ISS2-<NNNN>-<TYPE>` 名前空間へ移行しなければならない（MUST）。重要度（Rank）は ID に含めてはならない（MUST NOT）。

#### Scenario: Issue number becomes a zero-padded identifier
- **GIVEN** GitHub Issue #10 を起票し、作業種別を `FEATURE` と判定した
- **WHEN** 課題をリポジトリへ取り込む
- **THEN** 課題ID は `ISS-0010-FEATURE` となる

#### Scenario: Type is frozen after creation
- **GIVEN** `ISS-0010-FEATURE` として起票済みの課題
- **WHEN** 作業の性質が `HOTFIX` に変わった
- **THEN** ID は変更せず、作業種別の変更は新しい課題の起票として扱う

#### Scenario: Number overflow moves to the ISS2 namespace
- **GIVEN** Issue 番号が 10000 の課題
- **WHEN** 課題ID を採番する
- **THEN** ID は `ISS2-10000-<TYPE>` となり、既存の `ISS-` ID と衝突しない

### Requirement: Per-issue files are the source of truth
合意済みの課題は `docs/issues/ISS-<NNNN>-<TYPE>.md` として 1 課題 1 ファイルで記録しなければならない（MUST）。ディレクトリはフラットとし、Status 変更のためにパスを移動してはならない（MUST NOT）。各基調ファイルは front-matter に `id` / `status` / `category` / `agreed` / `change` / `source` を持たなければならない（MUST）。`rank` はファイルに持たない（MUST NOT）。派生言語ファイル（例: `docs/issues/ISS-<NNNN>-<TYPE>.ja.md`）が存在する場合、YAML front-matter を重複させてはならず（MUST NOT）、1 行目に基調課題ファイルを参照する `ai-ddd-translation` ヘッダを持たなければならない（MUST）。

#### Scenario: Agreed issue is recorded as one file
- **GIVEN** 人間が `ISS-0010-FEATURE` の着手を明示的に指示した
- **WHEN** 課題をリポジトリへ取り込む
- **THEN** `docs/issues/ISS-0010-FEATURE.md` が追加され、英語本文と ID・状態・カテゴリ・合意日・出典 Issue を記録した front-matter が含まれる

#### Scenario: Status change edits only that issue's file
- **GIVEN** `docs/issues/ISS-0010-FEATURE.md` の `status` が `ready`
- **WHEN** 変更を起票して `proposed` に進める
- **THEN** そのファイルの `status`（および `change`）行だけが変更され（`.ja.md` がある場合は再スタンプする）、他の課題ファイルやパスは変更されない

#### Scenario: Derived issue sibling is ignored by roadmap loader
- **GIVEN** `docs/issues/` に `ISS-0011-CHORE.md`（front-matter あり）と `ISS-0011-CHORE.ja.md`（`ai-ddd-translation` ヘッダあり・front-matter なし）がある
- **WHEN** `ai-ddd roadmap --check --target .` を実行する
- **THEN** `loadIssueFiles` は `ISS-0011-CHORE.ja.md` をスキップし、基調ファイル `ISS-0011-CHORE.md` のみを検証する

### Requirement: Status and category value domains
`status` は `ready` / `proposed` / `review` / `done` / `hold` / `rejected` のいずれかでなければならない（MUST）。`category` は `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL` のいずれかでなければならない（MUST）。`agreed` は ISO 8601 の日付（`YYYY-MM-DD`）でなければならない（MUST）。`change` は `proposed` から `review` まで対応する変更名を持たなければならない（MUST）。`done` 課題は文書のみの課題のために `change` を空にしてよい（MAY）。

#### Scenario: Invalid status is rejected
- **GIVEN** front-matter の `status` が `doing` である
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、ファイルと不正な値を報告する

#### Scenario: Proposed issue without a change is rejected
- **GIVEN** `status: proposed` だが `change` が空の課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、対応変更の欠落を報告する

#### Scenario: Done issue without a change is allowed
- **GIVEN** `status: done` かつ `change` が空の課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 変更欠落エラーは報告されない

### Requirement: Issue status integrity against parameters and archive state
`ai-ddd roadmap --check --target <dir>` は課題パラメーターと OpenSpec 変更ディレクトリ間の status 整合性を検査しなければならない（MUST）:
- `status: ready` の課題は `## Parameters` / `## パラメーター` セクション内に未チェックの最上位項目（`- [ ]` / `* [ ]`）があってはならない（MUST NOT）。インデントされた未選択オプション行は無視する（MUST）。`hold` など他の status は検査しない。
- `status: proposed` または `status: review` の課題は `openspec/changes/<change>` の active な変更を参照しなければならない（MUST）（archive 済みの変更は不可）。
- `status: done` で非空の `change` を持つ課題は `openspec/changes/archive/` の archive 済み変更を参照しなければならない（MUST）（active な変更は不可）。

#### Scenario: Ready issue with undecided parameter is rejected
- **GIVEN** `status: ready` で `## Parameters` 配下に `* [ ] 1. ...` が残る課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し `[Undecided Parameters]` を報告する

#### Scenario: Proposed issue referencing an archived change is rejected
- **GIVEN** `status: proposed` で `change` が `openspec/changes/archive/` のみに存在する課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し `[Archived Change]` を報告する

#### Scenario: Done issue referencing an active change is rejected
- **GIVEN** `status: done` で `change` が `openspec/changes/<change>` のみに存在する課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し `[Unarchived Change]` を報告する

### Requirement: Roadmap is generated from issue files
`docs/roadmap.md`（英語基調）と `docs/roadmap.ja.md` は `docs/issues/` から生成しなければならない（MUST）。列は `ID` / `Category` / `Title` / `Agreed` / `Change` / `Status` でなければならない（MUST）。`done` と `rejected` の課題は roadmap に出力してはならない（MUST NOT）。roadmap は生成物であり、手編集してはならない（MUST NOT）。

#### Scenario: Roadmap lists active issues only
- **GIVEN** `docs/issues/` に `ready` / `proposed` / `done` の課題がある
- **WHEN** `ai-ddd roadmap --write --target <dir>` を実行する
- **THEN** `docs/roadmap.md` には `ready` と `proposed` の行だけが出力され、`done` の行は出力されない

#### Scenario: Generated roadmap is refreshed after regeneration
- **GIVEN** 2 つのブランチがそれぞれ別の課題ファイルを追加し、`docs/roadmap.md` が競合した
- **WHEN** マージ後に `ai-ddd roadmap --write --target <dir>` を実行する
- **THEN** `docs/roadmap.md` は現在の `docs/issues/` の内容から再生成され、手作業のマージなしに整合する

### Requirement: Roadmap consistency check
`ai-ddd roadmap --check --target <dir>` は、ID 形式（`ISS-` / `ISS2-`）、ファイル名と `id` の一致、ID の重複、`status` / `category` の値域、`agreed` の日付形式、`proposed` 以降の `change` の存在、proposal.md が宣言する ISS の存在、既存 `REQ-` / `SCN-` / `UT-` / `IT-` との衝突、および `docs/roadmap.md` の鮮度を検査しなければならず（MUST）、違反があれば終了コード 1 で失敗しなければならない（MUST）。`docs/issues/` が存在しないプロジェクトでは検査をスキップしなければならない（MUST）。

#### Scenario: Orphan proposal reference is rejected
- **GIVEN** proposal.md が `Issue: ISS-0010-FEATURE` を宣言しているが `docs/issues/ISS-0010-FEATURE.md` が存在しない
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、孤立した ISS 参照を報告する

#### Scenario: Projects without a roadmap are skipped
- **GIVEN** `docs/issues/` を持たない生成プロジェクト
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 0 で終了し、roadmap 検査を行わない

### Requirement: Proposal declares its source issue
roadmap を使うプロジェクトの proposal.md は、`# Proposal` の直後に `Issue: ISS-<NNNN>-<TYPE>` の 1 行を置かなければならない（MUST）。1 課題は 1 要求・1 変更に対応しなければならず（MUST）、1 要求は複数の `REQ-` を持ってよい。独立した要求が 2 つ出てきた場合は、課題を分割しなければならない（MUST）。

#### Scenario: Proposal carries the issue line
- **GIVEN** `ISS-0010-FEATURE` に対応する変更
- **WHEN** proposal.md を作成する
- **THEN** `# Proposal` の直後に `Issue: ISS-0010-FEATURE` の 1 行が存在する

#### Scenario: Two independent requirements split the issue
- **GIVEN** 1 つの課題から性能と監査性という独立した 2 要求が出てきた
- **WHEN** 変更を起票する
- **THEN** 課題を 2 つに分割し、それぞれが 1 要求・1 変更に対応する

### Requirement: Migration of existing issue identifiers
既存の課題ID（`ISS-<TYPE>-<NNN>` 形式）は新しい形式へ移行しなければならない（MUST）。旧 ID は破棄し、対応表を保持してはならない（MUST NOT）。既存の Issue タイトルは新しい ID に更新しなければならない（MUST）。

#### Scenario: Existing issue titles are rewritten
- **GIVEN** タイトルが `ISS-QUAL-003: ...` である Issue #10
- **WHEN** 移行を実施する
- **THEN** タイトルは `ISS-0010-FEATURE: ...` に更新され、旧 ID はリポジトリにも Issue タイトルにも残らない

### Requirement: AI Sub-Issue provenance and delegated agreement semantics
`src/roadmap.js` は任意の `origin`（`human` | `ai-sub-issue`、既定 `human`）、`parent`、`delegated_at` フィールドを解析しなければならない（SHALL）。`origin` が `ai-sub-issue` の場合、`agreed` は空でなければならず（違反時は `[Misrepresented Human Agreement]`）、`delegated_at` は `YYYY-MM-DD`、`parent` は循環なく人間合意済みの祖先へ辿れなければならず、`status: ready` では `[Undecided Parameters]` を引き続き適用しなければならない（MUST）。ロードマップの `Agreed` 列には `delegated:<date>` を描画する。

#### Scenario: Misrepresented agreement and valid delegated Sub-Issue
- **GIVEN** `agreed: 2027-01-02` を持つ `ai-sub-issue` と、空 `agreed`・妥当な `delegated_at`・人間の親を持つ `ai-sub-issue`
- **WHEN** `checkRoadmap` と `renderRoadmap` を実行したとき
- **THEN** 前者は `[Misrepresented Human Agreement]` で失敗し、後者は成功して `Agreed` 列に `delegated:<date>` を表示する

### Requirement: Sub-Issue deduplication, rate caps, and flow reporting
`checkSubIssueCreation` は親の存在確認、完全一致または類似タイトル（Jaccard >= 0.75）の重複拒否、親単位およびループ単位の上限超過時における `escalate: true` を適用しなければならない（SHALL）。`buildIssueFlowReport` と `ai-ddd roadmap --flow` は人間 vs AI Sub-Issue のステータス別件数、親グループ、例外、リンクを集計しなければならない（SHALL）。

#### Scenario: Duplicate and cap checks escalate cleanly
- **GIVEN** 既存の AI Sub-Issue を持つ人間の親課題
- **WHEN** `checkSubIssueCreation` が類似タイトルまたは `maxPerParent` / `maxPerLoop` 超過を検査したとき
- **THEN** 重複参照または `escalate: true` とともに `allowed: false` を返す
