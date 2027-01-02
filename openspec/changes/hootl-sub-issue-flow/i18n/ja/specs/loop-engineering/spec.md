<!-- ai-ddd-translation: source=../../../../specs/loop-engineering/spec.md sha256=a129a5849a5701318a90b01855137690328dca68ff8d807a0c8c9f4fa6a2cc54 locale=ja -->

## ADDED Requirements

### Requirement: HOOTL sub-issue guardrail command
CLI は `ai-ddd loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text>` を提供し、任意の `--max-per-parent` / `--max-per-loop` で `checkSubIssueCreation` を実行し、ブロックまたはエスカレーション時に非ゼロ終了しなければならない（SHALL）。`skills/loop-hootl/SKILL.md` は委任 Sub-Issue の来歴、重複排除、件数上限、および `roadmap --flow` 観測手順を記載しなければならない（SHALL）。

#### Scenario: CLI blocks duplicate or capped sub-issue creation
- **GIVEN** 一致する兄弟 Sub-Issue または上限到達済みの親課題
- **WHEN** `ai-ddd loop sub-issue-check` を実行したとき
- **THEN** 終了コード 1 で重複またはエスカレーション理由を出力する
