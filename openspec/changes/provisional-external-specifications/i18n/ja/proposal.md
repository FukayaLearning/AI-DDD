<!-- ai-ddd-translation: source=../../proposal.md sha256=125daacb5274c76aad98084288f61ce88a16f9d1452e413ec718b16f65f29489 locale=ja -->

# 提案

Issue: ISS-0058-FEATURE

## 背景

AI 開発ループ中に外部・ユーザー可視の仕様が未決定なとき、人間待ちで停止すると開発が進まず、仮値をハードコードすると後続の仕様確定時にコード・リリース変更コストが発生する。判断分類、起動時設定優先順位、`presentation/i18n/` 境界、`spec-leakage` ルール、および TODO クリーンアップ手続きを定義し、トレーサビリティと仕様純度を保ちながらループを継続できるようにする。

## 変更内容

- `src/provisional.js` を追加し、判断分類、起動時設定解決（`env > config file > built-in default`）、`presentation/i18n/` 境界検証、暫定 TODO 解決（`promoted-permanent` | `retired-fixed`）を実装する。
- `src/cli.js` に `ai-ddd loop todo-resolve --run-id <id> --todo-id <tid> --resolution <promoted-permanent|retired-fixed>` を追加し、`src/loop.js` で解決メタデータの保持とレポート表示を行う。
- `src/leakage.js` に `env-access` デフォルトルールを追加し、英語ベース `spec.md` 内の `process.env.*`、`os.environ`、`os.getenv`、`os.Getenv`、`env::var` 参照を検出する。
- `schemas/ddd-driven/templates/design.md` に `## Provisional External Specifications` セクションを追加し（スキーマバージョン `4` は維持）、全4つのリファレンス例へ同期する。
- `skills/ddd-workflow/SKILL.md`、`skills/loop-hotl/SKILL.md`、`skills/loop-hootl/SKILL.md` を更新し、ルートツールディレクトリおよび全4つの例へ同期する。
- `docs/provisional-specs.md`（およびスタンプ済み `docs/provisional-specs.ja.md`）を追加し、`ai-ddd.config.json` の `verification.docs` に登録する。
- `tests/provisional.test.mjs` を追加し、`tests/run-all.mjs` に登録する。

## 機能

### 新規機能

- `provisional-specs`: 非ブロッキングな暫定外部仕様のための判断分類、起動時設定優先順位、`presentation/i18n/` 境界、暫定 TODO クリーンアップライフサイクル、およびプラットフォーム指針。

### 変更機能

- `spec-leakage`: `env-access` ルールにより英語ベース `spec.md` 内の生の環境変数アクセス式を検出する。
- `ddd-schema`: スキーマバージョン `4` を維持したまま `ddd-driven` の `design.md` テンプレートに `## Provisional External Specifications` セクションを追加する。

## 影響範囲

- 新規モジュール: `src/provisional.js`、`tests/provisional.test.mjs`、`docs/provisional-specs.md`（および `.ja.md`）。
- 変更モジュール: `src/leakage.js`、`src/loop.js`、`src/cli.js`、`ai-ddd.config.json`、`tests/run-all.mjs`。
- 同期対象: `schemas/ddd-driven/templates/design.md`、`skills/{ddd-workflow,loop-hotl,loop-hootl}/SKILL.md`（ルートおよび `examples/{typescript,python,go,rust}/`）。
- 後方互換の追加変更であり、スキーマバージョンは `4` のまま維持される。
