## MODIFIED Requirements

### Requirement: Examples demonstrate Japanese localization
各サンプルは `locale: { base: "en", supported: ["ja"] }` で構成され、変更・メイン仕様・`docs/domain/`・試験仕様書の日本語派生翻訳（`i18n/ja/` および `.ja.md`）を持ち SHALL する。さらに `en` 基調カタログのハッシュを追跡するスタンプ済み `presentation/i18n/translations.lock.json` を保持し、`ai-ddd verify` を通 MUST する。Web UI は既定で基調言語 `en` を表示し、実行時切替（`APP_LOCALE=ja`）で `ja` を表示 MUST する。ブラウザテストおよび結合テストは `en`（既定）と `ja`（サポート言語）の両ロケールで描画を検証 MUST する。

#### Scenario: Browser test verifies both locales
- **GIVEN** モック UseCase を注入して起動したサンプルの Web UI
- **WHEN** ヘッドレスブラウザで `en`（基調言語）と `ja`（サポート言語）それぞれのカタログで注文作成画面を表示する
- **THEN** 各ロケールのカタログ文言と HTML 言語属性が表示されることを検証する

#### Scenario: Integration test verifies default base locale and supported switch
- **GIVEN** `locale: { base: "en", supported: ["ja"] }` で構成された各リファレンスサンプルの実行物
- **WHEN** 既定設定（環境変数未指定）と `APP_LOCALE=ja` 指定のそれぞれでトップ画面を表示する
- **THEN** 既定では `<html lang="en">` と英語文言、`APP_LOCALE=ja` 指定時は `<html lang="ja">` と日本語文言が表示される

#### Scenario: Reference examples maintain Web UI catalog hash lock
- **GIVEN** `examples/{typescript,python,go,rust}/` の各リファレンスサンプル
- **WHEN** `ai-ddd verify --target examples/<lang>` を実行する
- **THEN** 各サンプルに `presentation/i18n/translations.lock.json` が存在し、`en` カタログと一致する `ja` の SHA-256 ハッシュが記録されて検証が成功する
