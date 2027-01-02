<!-- ai-ddd-translation: source=../../../../specs/post-merge-close/spec.md sha256=1059c8ecdf858aed7b02d9cf9c137b9813ba86e55c19f73bf922b70f578d8194 locale=ja -->

# Spec Delta

## ADDED Requirements

### Requirement: Mode-aware post-merge follow-up merge policy
`ai-ddd roadmap --close` はマージ済み PR メタデータから `Mode: <HITL|HOTL|HOOTL>` を検出（既定 `HITL`）して `reviewMode` と `followupMergePolicy`（`HITL`/`HOTL` は `"human"`、`HOOTL` は `"auto"`）を返さなければならず（MUST）、`post-merge-close.yml` は `"auto"` の場合のみ自動マージする。

#### Scenario: HITL or HOTL merged PR leaves follow-up PR for human merge
- **GIVEN** `HITL` または `HOTL` を示すマージ済み PR
- **WHEN** `ai-ddd roadmap --close --json` を実行する
- **THEN** `followupMergePolicy` は `"human"` となり自動マージしない

#### Scenario: HOOTL merged PR permits automatic follow-up merge
- **GIVEN** `Mode: HOOTL` を指定したマージ済み PR
- **WHEN** `ai-ddd roadmap --close --json` を実行する
- **THEN** `reviewMode` は `"HOOTL"`、`followupMergePolicy` は `"auto"` となる
