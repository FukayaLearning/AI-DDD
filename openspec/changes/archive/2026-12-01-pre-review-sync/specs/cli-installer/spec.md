# Spec Delta

## ADDED Requirements

### Requirement: Base branch sync check for the roadmap command
`ai-ddd roadmap --check --target <dir> --base <ref>` は、現在のブランチが `<ref>` を含まない場合に終了コード 1 で失敗 SHALL する。`--base` が指定されない場合は既存の roadmap 検査のみを実行 SHALL する。対象が Git 管理下でない場合は base 検査をスキップ SHALL する。

#### Scenario: Branch behind the base fails
- **GIVEN** `feat/example` ブランチが `origin/master` の最新コミットを含んでいない
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、base ブランチの取り込みが必要であることを報告する

#### Scenario: Up-to-date branch passes
- **GIVEN** `feat/example` ブランチが `origin/master` を含む
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** コマンドは roadmap 検査を実行し、違反がなければ終了コード 0 で終了する

#### Scenario: Non-Git target skips the base check
- **GIVEN** Git 管理下でないターゲットディレクトリ
- **WHEN** `ai-ddd roadmap --check --target <dir> --base origin/master` を実行する
- **THEN** base 検査はスキップされ、roadmap 検査の結果のみで終了する
