# Design

## Context

`ai-ddd init` の生成物は `src/installer.js` の `buildOpenSpecConfig()` と `buildAgentsMd()` がテンプレート文字列として組み立てている。現状:

- `buildOpenSpecConfig()` は `rules.tasks` に `Order TDD strictly: Strategic Docs -> ...` を **クォートなし**で出力する。`:` の後ろに空白があるため YAML はこの要素をマッピングと解釈し、`openspec` CLI は `tasks` の rules を無視する（`openspec new change` 実行時に警告）。
- 生成 `config.yaml` の `rules.tasks` / `operations.apply.guidance` に `[verify]` / evidence 規約がない。
- `buildAgentsMd()` に evidence 規約の記述がない。

ルートの `openspec/config.yaml` は既に証跡規約を `rules.tasks`（4 項目、すべてクォート済み）と `operations.apply.guidance` に持っているため、生成側をルートに揃えるのが方針。

## Goals / Non-Goals

**Goals:**
- 生成 `config.yaml` の `rules.tasks` と `operations.apply.guidance` をルートと同一内容にする（`[verify]`、`evidence/<task-id>/`、README ラベル、`check.sh`/`result.txt`/`review.md`、タスクコミット同梱、アーカイブ保持）。
- 生成 YAML の全スカラーを、`:` を含んでも文字列として解釈される安全な形で出力する。
- 生成 `AGENTS.md` に evidence 規約の節を追加する。
- examples の `config.yaml` を再生成し、ドリフト検査を維持する。
- 生成 config の rules が文字列配列として解析できることを検証に追加する。

**Non-Goals:**
- `openspec-*` スキル本体への規約書き込み（CLI 生成物であり `openspec update` で上書きされるため）。
- `ddd-driven` schema のバージョン増分（成果物グラフ・テンプレート変更ではないため v4 のまま）。
- 既存生成プロジェクトの自動移行（再 init または手動更新に委ねる）。

## Decisions

### D1: YAML 安全な出力方式
- **採用**: `buildOpenSpecConfig()` 内で各ルール文字列を JSON 文字列としてクォートする（`JSON.stringify(value)` の出力はダブルクォート付きの YAML スカラーとして有効）。
- **代替案**: `yaml` パッケージで構造からシリアライズする。依存追加と出力順序の制御が必要になるため見送り。
- **理由**: テンプレート文字列方式を維持しつつ、最小変更で誤解釈を排除できる。

### D2: ルートとの規約同期
- 生成側の `rules.tasks` はルート `openspec/config.yaml` の 4 項目を基準にする。ルート文言を変更したら生成側も追随させる（両者の一致はテストで検査する）。
- **代替案**: ルート config を実行時に読み込んで生成する。プラットフォーム配布物にリポジトリ固有ファイルへの依存を持ち込むため、テンプレートとして保持する方を採用。

### D3: AGENTS.md への追加
- 既存の「3. Git Branching & Per-Task Commit Discipline」節の後に「Verification Evidence」節を追加し、`[verify]`、`evidence/<task-id>/`、README ラベル、`ai-ddd evidence --check` を列挙する。

### D4: 検証の追加
- `tests/governance.test.mjs` または `tests/cli.test.mjs` に、生成 `config.yaml` を YAML 解析し `rules.tasks` が文字列配列であることを検査するテストを追加する。
- examples の `config.yaml` は `src/installer.js` の生成関数を用いて再生成し、`scripts/check-drift.mjs` の対象に含める（既存のドリフト検査に config.yaml を加える場合は同スクリプトを更新）。

## Risks / Trade-offs

- [生成 config の再生成が examples の手調整を失う] → 再生成前に examples と生成テンプレートの差分を確認し、手調整が無いことを確認してから置換する。
- [JSON 文字列クォートが YAML パーサによっては読みづらくなる] → 実質的な可読性影響は小さく、誤解釈回避を優先する。
- [テスト追加で既存テストの実行時間が微増] → 1 テストのみの追加に留める。

## Migration Plan

- 既存の生成プロジェクトは再 `ai-ddd init` または `openspec/config.yaml` の手動更新で反映する（自動移行は Non-Goal）。
- ロールバックは `src/installer.js` の差分を取り消すことで可能。

## Open Questions

なし
