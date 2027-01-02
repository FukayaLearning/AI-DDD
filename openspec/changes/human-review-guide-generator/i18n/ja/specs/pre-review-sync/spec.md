<!-- ai-ddd-translation: source=../../../../specs/pre-review-sync/spec.md sha256=5b309325f578c5031c42dc9d4032e0ed928f7791a90a2808c89afc6f82c4d82f locale=ja -->

## ADDED Requirements

### Requirement: PR template references review guide and human checklist
`.github/pull_request_template.md` は `Issue`、`Change`、`Base Branch`、`Mode`、`Review-Unit` のプレースホルダー、`docs/reviews/<change>/guide.md` および `evidence/index.md` への参照、推奨の読む順番、機械検査を CI へ委任する人間向けレビューチェックリストを含まなければならない（MUST）。

#### Scenario: PR template carries review guide and metadata fields
- **GIVEN** `.github/pull_request_template.md`
- **WHEN** テンプレートを検査したとき
- **THEN** `Issue`、`Change`、`Base Branch`、`Mode`、`Review-Unit`、`guide.md`、`evidence/index.md`、読む順番、人間向けチェックリストが含まれる
