# Spec Delta

## ADDED Requirements

### Requirement: Issue-to-requirement traceability chain
roadmap を使うプロジェクトでは、トレース連鎖を `ISS-<NNNN>-<TYPE> --> proposal.md の Issue: 行 --> REQ-<CTX>-NNN --> SCN- --> UT-/IT- --> @implements` として MUST 確立する。proposal.md の `Issue:` 行が参照する ISS は `docs/issues/` に存在 MUST する。

#### Scenario: Issue is traceable to requirements
- **GIVEN** `Issue: ISS-0010-FEATURE` を宣言する proposal.md と `docs/issues/ISS-0010-FEATURE.md`
- **WHEN** トレーサビリティを確認する
- **THEN** `ISS-0010-FEATURE` → proposal.md → `REQ-<CTX>-NNN` → `SCN-` → `UT-/IT-` → `@implements` の連鎖が辿れる

#### Scenario: Proposal references a missing issue
- **GIVEN** proposal.md が `Issue: ISS-0010-FEATURE` を宣言しているが `docs/issues/ISS-0010-FEATURE.md` が存在しない
- **WHEN** `ai-ddd roadmap --check --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、存在しない ISS 参照を報告する
