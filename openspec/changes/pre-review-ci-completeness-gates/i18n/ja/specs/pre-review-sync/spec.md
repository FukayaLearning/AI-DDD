<!-- ai-ddd-translation: source=../../../../specs/pre-review-sync/spec.md sha256=1265165c1908ff811d68d428777ee922401e3bddc685f00d040f255dd490afc4 locale=ja -->

# Spec Delta

## ADDED Requirements

### Requirement: Artifact completeness checks in pre-review CI workflow
`.github/workflows/pr-check.yml` は `ai-ddd verify --profile docs --target .`、`ai-ddd evidence --check --target .`、アクティブ変更の `openspec validate --strict`（0 件時はスキップログ）、`openspec validate --specs`、`diff -u AGENTS.md CLAUDE.md`、および example のトレーサビリティ鮮度検査を実行しなければならない（MUST）。

#### Scenario: Pre-review CI workflow executes completeness checks
- **GIVEN** `.github/workflows/pr-check.yml`
- **WHEN** ワークフロー定義を検査する
- **THEN** 上記のすべての完全性検査ステップが含まれている
