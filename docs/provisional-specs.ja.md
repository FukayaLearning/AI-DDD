<!-- ai-ddd-translation: source=provisional-specs.md sha256=76959e70112c5f0aa8d25db758a289e95920e0e0b548fcfe3a019551e7145ce9 locale=ja -->

# 暫定外部仕様ポリシー

本文書は、AI 開発ループが未確定の外部仕様に直面した際、人間待ちで停止せずに設定可能な暫定デフォルトで継続し、仕様リークを防ぎつつ人間確定後に TODO を整理する運用ルールを定める。

## 1. 判断分類

未確定判断は次の3分類（`src/provisional.js` の `DECISION_CLASSES`）で扱う。

| 分類 | 担当 | 振る舞い |
| :--- | :--- | :--- |
| `internal` | AI | 自律判断で継続する（例: 内部エラーマッピング、HTTP ステータス意味論、リファクタ構造）。 |
| `external-deferrable` | AI 暫定 -> 人間レビュー | 起動時に解決される設定可能なデフォルトで継続し、安定 TODO ID（`ai-ddd loop checkpoint --todo`）を記録してレポートへ載せる。 |
| `blocking` | 人間エスカレーション | 不可逆なデータ変更、セキュリティ／プライバシー／法務制約、または仕様衝突の場合**のみ**即時停止（`--run-status escalated`）する。 |

## 2. プラットフォームと生成アプリのスコープ

- **AI-DDD プラットフォーム**: 規約、`design.md` テンプレートセクション（`## Provisional External Specifications`）、`spec-leakage` 検査（`env-access`）、`src/provisional.js` ヘルパー、およびループ TODO 追跡（`ai-ddd loop todo-resolve`）を提供する。
- **生成アプリケーション**: 下記の優先順位と境界ルールを自身の実行時設定および `presentation/i18n/` カタログへ適用する。

## 3. 起動時設定の優先順位

振る舞いの暫定パラメーターは**プロセス起動時に1回解決**する（変更は再起動／再デプロイで反映し、動的リロードは要求しない）。

1. **環境変数**（`envKey`。未設定または空文字 `""` は無視）
2. **設定ファイル**（`configKey`。ドットパス参照）
3. **組み込みデフォルト**（`defaultValue`）

## 4. `presentation/i18n/` との境界

- **UI 文言（`boundary: "ui-copy"`）**: ユーザー向け文言や `DomainError` 表示メッセージは `presentation/i18n/` カタログ（`APP_LOCALE` で切替）に置き、暫定表現は TODO で追跡する。UI 文言に個別の環境変数上書きを作ってはならない。
- **振る舞いパラメーター（`boundary: "behavioral"`）**: 閾値、フィーチャーフラグ、タイムアウト、リトライ回数、外部契約パラメーターに環境変数／設定ファイルの上書きを使用する。

`validateProvisionalBoundary` は `envKey` を持つ `boundary: "ui-copy"` エントリを拒否する。

## 5. `spec-leakage` 準拠

- `spec.md` には観測可能な振る舞いとデフォルト結果のみをユビキタス言語で記述する。
- 環境変数名、設定ファイル形式、優先順位表は `design.md`、`docs/provisional-specs.md`、`docs/loops/<run-id>/report.md` に記録する。
- `DEFAULT_LEAKAGE_RULES` には `env-access` が含まれ、英語ベース `spec.md` 内の `process.env.<KEY>`、`os.environ`、`os.getenv`、`os.Getenv`、`env::var` を検出する。

## 6. 人間の仕様調整と TODO クリーンアップ

1. 設定値のみの調整（観測契約の変更なし）であれば、設定／i18n カタログを更新して TODO をクローズする。
2. 観測可能な契約が変わる場合は、履歴を書き換えず後続 OpenSpec 変更として扱う。
3. 暫定キーの肥大化を防ぐため、確定した TODO は明示的にクローズする。

```bash
node bin/ai-ddd.js loop todo-resolve \
  --run-id <run-id> \
  --todo-id <TODO-ID> \
  --resolution <promoted-permanent|retired-fixed> \
  --note "<decision summary>"
```

- `promoted-permanent`: 恒久的な実行時設定キーとして維持する。
- `retired-fixed`: 確定した仕様／i18n 値へ昇格し、暫定キーを廃止する。
