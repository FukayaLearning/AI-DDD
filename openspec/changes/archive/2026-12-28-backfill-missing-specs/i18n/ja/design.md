<!-- ai-ddd-translation: source=../../design.md sha256=1d9630a8692c34f00ba2d4693b166641ce3360890e0bd92aa8ebf2e199afb36f locale=ja -->

# Design

## Context

監査結果と背景については `proposal.md` を参照。対象の 3 変更（PR #40、#42、#43）はいずれも `specs/` delta ファイルも `skip_specs: true` も無い状態で既に実装・マージ・アーカイブ済みである。

## Goals / Non-Goals

**Goals:**
- PR #40、#42、#43 のマージ済み観測可能振る舞いを、現行コードベース（`src/leakage.js`、`src/doctor.js`、`src/config.js`、`src/cli.js`、`src/verifier.js`、`tests/run-all.mjs`、`.gitattributes`、`.github/pull_request_template.md`、`.github/workflows/pr-check.yml`）に根拠を置いた OpenSpec delta spec として明文化する。
- `openspec-sync-specs` を用いてそれらを `openspec/specs/` へマージし、日本語派生翻訳（`spec.ja.md` および `i18n/ja/`）を最新状態で刻印する。

**Non-Goals:**
- `openspec/changes/archive/` 配下の既存ディレクトリの遡及編集。
- ソースコード、テスト、ワークフロー、サンプルプロジェクト（`src/*`、`tests/*`、`.github/*`、`examples/*`）の変更。
- 本ブランチ内での `backfill-missing-specs` のアーカイブ（マージ時に `.github/workflows/post-merge-close.yml` がアーカイブできるよう、`status: review` のままアクティブに残す）。

## Decisions

### 1. Capability マッピング
- **PR #40（`2026-12-26-reduce-generated-diff-noise` / `ISS-0023-CHORE`）** → `pre-review-sync`（ADDED 要件 `Generated artifact diff noise reduction in pull requests`）。PR #40 は既存のレビュー前ゲートおよび文書要件と並び、PR 差分の可読性・衛生を扱う。
- **PR #42（`2026-12-27-spec-leakage-check` / `ISS-0021-FEATURE`）** → `cli-installer`（MODIFIED `Static architecture and coverage governance verification` に `--base <ref>` と実装漏洩失敗時の挙動を追記）＋新規 `spec-leakage` capability（既定ルール群、英語基調限定・増分スコープ、`specLeakage` 設定検証、`docs` プロファイルでのスキップ）。
- **PR #43（`2026-12-28-toolchain-doctor` / `ISS-0024-CHORE`）** → `cli-installer`（MODIFIED `Interactive and non-interactive project initialization` に `distribution` 永続化を追記＋ADDED `Local verification toolchain inspection command`）＋`pre-review-sync`（MODIFIED `CI pre-review gate` および `Pre-review sync documentation` に `--require-all` と `ai-ddd doctor` を反映）＋新規 `toolchain-doctor` capability（プローブおよび Playwright Chromium 検出、配布形態に応じた Docker 要件と設定フォールバック、`tests/run-all.mjs` のパリティ検査）。

代替案: 実装漏洩検査と doctor の詳細をすべて `cli-installer` に詰める案。`cli-installer` は既に 9 要件を抱えており、持続的なサブシステム単位で分離する既存規約（`change-evidence`、`issue-roadmap`、`post-merge-close`、`pre-review-sync`、`project-glossary`）に反するため却下した。

### 2. 既存アーカイブの保全と翻訳規約
- 履歴コミットおよび証跡の整合性を保つため、既存のアーカイブ済み変更には手を加えない。
- すべての日本語メイン仕様（`openspec/specs/*/spec.ja.md`）は、既存 12 仕様と揃えて英語の `### Requirement:` / `#### Scenario:` 見出しと括弧付き RFC 2119 タグ（`（MUST）`、`（MUST NOT）`、`（SHALL）`）を持つ自然な日本語で記述し、非推奨表現（`English master` / `英語マスター`）を使わない。
- `openspec/changes/backfill-missing-specs/i18n/ja/` 配下のアクティブ変更成果物は英語基調と対応させ、`ai-ddd i18n stamp` で刻印する。

### 3. 検証
- `openspec validate --specs` および `openspec validate backfill-missing-specs --strict`
- `openspec/specs/*/spec.ja.md` に対する非括弧 RFC 2119 トークン検査
- `node bin/ai-ddd.js roadmap --check --target . --base origin/master`
- `node bin/ai-ddd.js glossary --check --target .`
- `node bin/ai-ddd.js verify --target .`
- `node bin/ai-ddd.js evidence --check --change backfill-missing-specs`
- `npm test -- --require-all`
- `npm run verify:examples`

## Risks / Trade-offs

- [補完仕様とマージ済みコードの乖離] → すべての要件、ルール、フラグ、エラータグ、設定項目を `src/leakage.js`、`src/doctor.js`、`src/config.js`、`src/cli.js`、`src/verifier.js`、`tests/run-all.mjs`、`.gitattributes`、`.github/pull_request_template.md`、`.github/workflows/pr-check.yml` と照合した。
- [既存 `MODIFIED` ブロックでのシナリオ欠落] → 既存の要件本文と全存続シナリオをそのままコピーした上で拡張し、`openspec validate --specs` で検証する。
