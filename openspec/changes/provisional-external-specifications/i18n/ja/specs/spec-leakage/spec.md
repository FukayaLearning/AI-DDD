<!-- ai-ddd-translation: source=../../../../specs/spec-leakage/spec.md sha256=4365313210c061c7aad05850513905dabbd8a8106ac779a9011111f075e335b9 locale=ja -->

## ADDED Requirements

### Requirement: Environment-variable access leakage detection
`src/leakage.js` の `DEFAULT_LEAKAGE_RULES` は英語ベース `spec.md` ファイル内の生の環境変数アクセス式（`process.env.<KEY>`、`os.environ`、`os.getenv`、`os.Getenv`、`env::var`）に一致する `env-access` ルールを含み、`[Spec Leakage] <rel>:<line> '<term>' (env-access)` として報告しなければならない（SHALL）。

#### Scenario: Raw env access expressions in spec.md are flagged
- **GIVEN** `process.env.RETRY_LIMIT`、`os.getenv`、`os.Getenv`、または `env::var` を参照するアクティブな変更の `spec.md`
- **WHEN** `checkSpecLeakage` を実行したとき
- **THEN** 各出現がルール `(env-access)` 付きで報告される
