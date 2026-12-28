<!-- ai-ddd-translation: source=../../proposal.md sha256=6972aafcacb7e91d20b2f4b21e78b4943bb2802c3ad5416b244652be930941ff locale=ja -->

# Proposal
Issue: ISS-0049-CHORE

## Why

PR #1〜#48 および `openspec/changes/archive/` 配下の全 22 ディレクトリを監査した結果、`specs/` を持つ 14 件のアーカイブ済み変更はすべて `openspec/specs/` へ同期済みであり、5 件の文書・ライセンス変更は明示的に `skip_specs: true` を設定していた。しかし、直近にマージされた 3 件 — PR #40（`2026-12-26-reduce-generated-diff-noise` / `ISS-0023-CHORE`）、PR #42（`2026-12-27-spec-leakage-check` / `ISS-0021-FEATURE`）、および PR #43（`2026-12-28-toolchain-doctor` / `ISS-0024-CHORE`）— は `specs/` delta ファイルも `skip_specs: true` も無いまま提案・アーカイブされており、`openspec/specs/` がマージ済みの振る舞いと乖離している。

## What Changes

- 既存の 2 capability（`cli-installer`、`pre-review-sync`）と新規の 2 capability（`spec-leakage`、`toolchain-doctor`）にわたって、PR #40、PR #42、PR #43 のマージ済み観測可能振る舞いを網羅する delta spec を作成する。
- それらの delta spec を `openspec-sync-specs` によって `openspec/specs/` へ同期し、`openspec validate --specs` で検証する。
- 日本語派生翻訳（`openspec/specs/{cli-installer,pre-review-sync,spec-leakage,toolchain-doctor}/spec.ja.md`）およびアクティブ変更の日本語翻訳（`openspec/changes/backfill-missing-specs/i18n/ja/`）を作成して刻印する。
- `openspec/changes/archive/` 配下の既存ディレクトリおよび実装コード（`src/*`、`tests/*`、`.github/*`、`examples/*`）は一切変更しない。

## Capabilities

### New Capabilities

- `spec-leakage`: 英語基調の OpenSpec 仕様ファイルにおける実装漏洩の機械検査。既定ルール群、増分／変更ファイル単位のスコープ制御、および `ai-ddd verify` に統合された設定可能な `specLeakage` を扱う。
- `toolchain-doctor`: ローカル検証ツールチェーン（必須言語ランタイム、配布形態に応じた Docker、および Playwright ヘッドレス Chromium）の検査、設定/YAML からの配布形態解決、および `tests/run-all.mjs` におけるテスト前チェックを扱う。

### Modified Capabilities

- `cli-installer`: `ai-ddd init` での検証済み `distribution` の `ai-ddd.config.json` への永続化、`ddd-driven` プロジェクトでの `ai-ddd verify` における `--base <ref>` 受け渡しと仕様実装漏洩検査の実行、および `ai-ddd doctor` CLI サブコマンドの追加。
- `pre-review-sync`: CI レビュー前ゲートでの `npm test -- --require-all`（および用語集・ルート文書検証）の強制、`ai-ddd doctor` と CI 同等ローカルテスト手順の文書化、および生成物の差分ノイズ削減のための `.gitattributes` `linguist-generated=true` と `.github/pull_request_template.md` ガイドの明文化。

## Impact

- `openspec/specs/cli-installer/spec.md`、`openspec/specs/cli-installer/spec.ja.md`
- `openspec/specs/pre-review-sync/spec.md`、`openspec/specs/pre-review-sync/spec.ja.md`
- `openspec/specs/spec-leakage/spec.md`、`openspec/specs/spec-leakage/spec.ja.md`（新規）
- `openspec/specs/toolchain-doctor/spec.md`、`openspec/specs/toolchain-doctor/spec.ja.md`（新規）
- `docs/issues/ISS-0049-CHORE.md`、`docs/issues/ISS-0049-CHORE.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- `openspec/changes/backfill-missing-specs/`
