<!-- ai-ddd-translation: source=../../../../specs/loop-engineering/spec.md sha256=dc1f0f8efd2caeff1bda2687626b6e3f3ef4fbfee8bca56aa8bbc8328c0324aa locale=ja -->

# Spec Delta

## ADDED Requirements

### Requirement: GitFlow branch strategy, incremental sync, and HOOTL merge authority
プラットフォームは GitFlow 形式（`feature/*` -> `develop` -> `release/*` -> `<baseBranch>`）を規定し、`release` を `HOTL` 最終人間レビュー単位、`epic/*` を内部統合とする。`loop-hotl` は feature マージ前に `openspec sync` を実行し、HOOTL ベースブランチマージは厳格ゲートと監査ログを伴う `git.hootlMergePolicy` に従う。

#### Scenario: Git policy and loop skills describe GitFlow release review unit
- **GIVEN** `docs/git-policy.md`、`skills/loop-hotl/SKILL.md`、`skills/loop-hootl/SKILL.md`
- **WHEN** 文書を検査する
- **THEN** `develop` が `release` のソースであること、`release` が最終人間レビュー単位であること、feature ごとの `openspec sync`、および `git.hootlMergePolicy` が記載されている
