<!-- ai-ddd-translation: source=../../../../specs/issue-roadmap/spec.md sha256=a04049e2b1ca7fef0da6d7ce7fac678cdbec9a48157a8a3b26ae01fe893a6e28 locale=ja -->

## MODIFIED Requirements

### Requirement: ステータスとカテゴリの値域
`status` は `ready` / `proposed` / `review` / `done` / `hold` / `rejected` のいずれかでなければならない。`category` は `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL` のいずれかでなければならない。`agreed` は ISO 8601 日付（`YYYY-MM-DD`）でなければならない。`change` は `proposed` から `review` まで対応する変更名を保持しなければならない。`done` 課題は文書のみの課題のために `change` を空にしてよい。

#### Scenario: 空の change を持つ done 課題は許容される
- **GIVEN** `status: done` かつ `change` が空の課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 変更欠落エラーは報告されない

## ADDED Requirements

### Requirement: パラメーターとアーカイブ状態に対する課題 status の整合性
`ai-ddd roadmap --check --target <dir>` は課題パラメーターと OpenSpec 変更ディレクトリ間の status 整合性を検査しなければならない:
- `status: ready` の課題は `## Parameters` / `## パラメーター` セクション内に未チェックの最上位項目（`- [ ]` / `* [ ]`）があってはならない。インデントされた未選択オプション行は無視する。`hold` など他の status は検査しない。
- `status: proposed` または `status: review` の課題は `openspec/changes/<change>` の active な変更を参照しなければならない（archive 済みの変更は不可）。
- `status: done` で非空の `change` を持つ課題は `openspec/changes/archive/` の archive 済み変更を参照しなければならない（active な変更は不可）。

#### Scenario: 決定前パラメーターが残る ready 課題は拒否される
- **GIVEN** `status: ready` で `## Parameters` 配下に `* [ ] 1. ...` が残る課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し `[Undecided Parameters]` を報告する

#### Scenario: archive 済み変更を参照する proposed 課題は拒否される
- **GIVEN** `status: proposed` で `change` が `openspec/changes/archive/` のみに存在する課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し `[Archived Change]` を報告する

#### Scenario: active 変更を参照する done 課題は拒否される
- **GIVEN** `status: done` で `change` が `openspec/changes/<change>` のみに存在する課題ファイル
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** 終了コード 1 で失敗し `[Unarchived Change]` を報告する
