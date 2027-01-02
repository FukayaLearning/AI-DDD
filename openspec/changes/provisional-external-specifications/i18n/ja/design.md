<!-- ai-ddd-translation: source=../../design.md sha256=5d224e25ec0ffafc1e9fe01f753c507a9e881cd5a6c661850a874e80dcc383ab locale=ja -->

# 設計

## アプローチ

新規依存ゼロかつ後方互換の追加拡張として ISS-0058-FEATURE を実装する。

1. **`src/provisional.js`**:
   - `DECISION_CLASSES = ["internal", "external-deferrable", "blocking"]`、`PROVISIONAL_BOUNDARIES = ["behavioral", "ui-copy"]`、`PROVISIONAL_RESOLUTIONS = ["promoted-permanent", "retired-fixed"]` をエクスポートする。
   - `resolveConfigValue({ envKey, configKey, defaultValue, env = process.env, config = {}, parse })`: `env[envKey]`（`undefined` と空文字 `""` は無視）、続いて `config` のドットパス参照 `configKey`、最後に `defaultValue` を返し、`{ value, source: "env" | "config" | "default", key }` を返す。
   - `loadProvisionalConfig(definitions, options)`: `validateProvisionalBoundary` で各境界を検証したうえで起動時に一括解決する（動的リロードなし）。
   - `validateProvisionalBoundary(entry)`: `boundary` の妥当性を確認し、`boundary === "ui-copy"` かつ `envKey` が設定されている場合は拒否する。
   - `resolveProvisionalTodo({ targetDir = ".", runId, todoId, resolution, note = "", now })`: `docs/loops/<run-id>/state.json` 内の対象 TODO に `resolution`、`resolvedAt`、`note` を記録し、チェックポイントを追加する。
2. **`src/leakage.js`**:
   - `DEFAULT_LEAKAGE_RULES` に `env-access` ルールを追加する。
3. **`src/cli.js`**:
   - `ai-ddd loop todo-resolve --run-id <id> --todo-id <tid> --resolution <promoted-permanent|retired-fixed> [--note <text>] [--target <dir>] [--json]` を追加する。
4. **スキーマ・スキル・文書**:
   - `schemas/ddd-driven/templates/design.md` に `## Provisional External Specifications` を追加し（バージョン `4` 維持）、全4例へ同期する。
   - `skills/ddd-workflow/SKILL.md`、`skills/loop-hotl/SKILL.md`、`skills/loop-hootl/SKILL.md` を更新し、ルートツールディレクトリおよび全4例へ同期する。
   - `docs/provisional-specs.md`（およびスタンプ済み `.ja.md`）を追加し、`ai-ddd.config.json` の `verification.docs` に登録する。

## Spec-Leakage 配慮

- `spec.md` には観測可能な振る舞いと境界のみを記述し、環境変数名・設定ファイル形式・優先順位表は `design.md`、`docs/provisional-specs.md`、レポート側に記載する。
