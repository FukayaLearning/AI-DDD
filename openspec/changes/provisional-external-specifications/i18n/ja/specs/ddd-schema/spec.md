<!-- ai-ddd-translation: source=../../../../specs/ddd-schema/spec.md sha256=2f6975e92fe5f301736a76439f189d25dfb59c55137b485123e729620388eef1 locale=ja -->

## ADDED Requirements

### Requirement: Provisional external specifications section in design template
`ddd-driven` の `design.md` テンプレートはスキーマバージョン `4` を維持したまま、暫定の振る舞い設定キー、優先順位（`env > config > default`）、起動時反映、`presentation/i18n/` UI 文言境界、TODO ID、およびクリーンアップ解決結果を記録する `## Provisional External Specifications` セクションを含まなければならない（SHALL）。

#### Scenario: Design template includes provisional specifications section
- **GIVEN** `schemas/ddd-driven/templates/design.md` および同期された各リファレンス例のコピー
- **WHEN** テンプレートおよび `schema.yaml` を検査したとき
- **THEN** `design.md` に `## Provisional External Specifications` が含まれ、`schema.yaml` はバージョン `4` のままである
