# Design

## Context

動機は `proposal.md` を参照。ここでは方針を規定する現状と制約のみ整理する。

- `FukayaLearning/AI-DDD` は `PUBLIC` リポジトリで、ルートに `LICENSE` がない（GitHub `licenseInfo: null`）。
- ルートの `package.json` はゼロ依存の Node.js CLI（`"type": "module"`, `"engines": { "node": ">=22.0.0" }`）で、`license` フィールドがない。
- ルートの `README.md` は英語 1 ファイル構成で（`README.ja.md` はない）、`## License` セクションがない。
- 同梱の OpenSpec 標準スキル（`.agents/`・`.claude/`・`.github/`・`.hermes/` の `skills/openspec-*/SKILL.md`）は frontmatter に `license: MIT` / `author: openspec` を既に持つ。
- `skills/ddd-workflow/SKILL.md` は `scripts/check-drift.mjs` により `examples/{typescript,python,go,rust}/` の 4 ツール分（計 16 コピー）と完全一致検査されている。
- `docs/issues/ISS-0030-CHORE.md` はまだ旧見出し `## 未決` のままで、PR #28（`ISS-0027-CHORE`）で導入された `## パラメーター` 規約に未追従である。
- GitHub Issue #30 のパラメーター 1〜4 はすべて人間により確定済み（1: A / 2: A / 3: A / 4: A）。

## Goals / Non-Goals

**Goals:**

- GitHub の Licensee により `MIT` ライセンスとして自動認識されるルート `LICENSE` を配置する。
- npm パッケージ規約に沿う SPDX 識別子と、閲覧者が `LICENSE` に辿れる英語の `## License` セクションを最小変更で整備する。
- `docs/issues/ISS-0030-CHORE.md`・`docs/roadmap.md` / `docs/roadmap.ja.md`・GitHub Issue #30 を確定済みのパラメーターと一致させる。

**Non-Goals:**

- `examples/*` の各マニフェスト（`package.json` / `pyproject.toml` / `Cargo.toml` / `go.mod`）へのライセンス追記。
- `skills/ddd-workflow/SKILL.md` および `examples/*` 側 16 コピーの編集。
- 同梱 OpenSpec スキル群の frontmatter（`author: openspec` / `license: MIT`）の変更。
- `ai-ddd init` へのライセンス生成機能追加、およびそのための別課題起票。

## Decisions

### D1: ルート `LICENSE` に改変なしの標準 MIT License 本文を配置する

標準の MIT License 全文をそのまま記載し、独自の注釈や見出しを追加しない。

- 理由: GitHub の自動認識（Licensee）が確実に `MIT` を検出できるようにするため。同梱の OpenSpec スキル（MIT）とも完全に整合する（パラメーター1 選択肢A）。
- 代替案: Apache License 2.0（特許条項・NOTICE 管理が MIT より重いため不採用）、独自注釈付き LICENSE（Licensee の自動認識から外れる恐れがあるため不採用）。

### D2: 著作権表記は `Copyright (c) 2026 Takashi Fukaya` とする

- 理由: リポジトリの全コミット年（2026 年）および作者の権利主体（個人名義）と一致し、帰属先が明確なため（パラメーター2 選択肢A）。
- 代替案: `2026 FukayaLearning`（法人格のない Org 名義より個人名義を優先するため不採用）、`2026 AI-DDD Contributors`（法的帰属先が曖昧になるため不採用）。

### D3: 記載範囲をルート `LICENSE`・`package.json`・`README.md` に限定する

- ルート `package.json` に `"license": "MIT"`（SPDX 識別子）を追加する。
- ルート `README.md` 末尾に英語の `## License` セクションを追加し、MIT License 採用と `[LICENSE](LICENSE)` への相対リンクを記載する（既存 `README.md` が英語 1 ファイルのため言語を統一する）。
- `examples/*` マニフェスト、`skills/ddd-workflow/SKILL.md`（16 ファイルのドリフト同期が必要）、および同梱 OpenSpec スキルの frontmatter は変更しない。
- 理由: 最小変更で GitHub 自動認識・npm 規約・閲覧者への明示を網羅し、不要な差分と OpenSpec 由来スキルの帰属改変を避けるため（パラメーター3 選択肢A）。
- 代替案: `examples/*` マニフェストにも追記（変更対象が増え、`go.mod` には項目自体がないため不採用）、`LICENSE` のみ（`package.json`・`README.md` から種別が読み取りにくいため不採用）。

### D4: `ai-ddd init` 対応は不要としてスコープ外・別課題起票なしとする

- 理由: 本課題（`ISS-0030-CHORE`）は AI-DDD リポジトリ自体のライセンス整備に限定し、`ai-ddd init` が生成するプロジェクトへのライセンス生成機能はそもそも不要との人間判断による（パラメーター4 選択肢A）。
- 代替案: 本課題に `--license` 実装を含める（CLI 仕様・テスト・4 言語スケルトンへ波及するため不採用）、別 `FEATURE` 課題を起票する（不要と判断されたため不採用）。

### D5: spec は変更しない（`skip_specs: true`）

`.openspec.yaml` に `skip_specs: true` を設定し、`specs/` ディレクトリを作成しない。

- 理由: 文書・メタデータの追加のみで、CLI や既存 capability の観測可能な振る舞いは変わらないため（`2026-12-08-document-concept` / `2026-12-08-issue-parameters` と同じ運用）。
- 代替案: 新規 capability や `cli-installer` に要件を追加（振る舞い変更がないため不採用）。

### D6: pre-issue の規約追従・状態更新・roadmap 再生成・Issue #30 本文同期

- `docs/issues/ISS-0030-CHORE.md` の `status` を `proposed`、`change` を `add-repository-license` に更新し、`## 未決` を `## パラメーター` に改名したうえでパラメーター 1〜4 を `[x]`（決定値明記、未選択選択肢は `[ ]` のまま保持）にする。
- `期待する姿` から「（未決の結果に応じて）`examples/*` のマニフェストにもライセンス情報を反映する。」の条件付き記述を整理する。
- `node bin/ai-ddd.js roadmap --write --target .` で `docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。
- `gh issue edit 30` で GitHub Issue #30 本文を `docs/issues/ISS-0030-CHORE.md` 本文（front-matter 除く）と一致させる。
- 理由: `docs/issue-rules.md`（§2・§4・§5・§6）および `AGENTS.md` §5 の同期・鮮度検査ルールに従うため。
- 代替案: `## 未決` を残す（PR #28 の規約に不整合となるため不採用）、Issue #30 をコメントのみで済ませる（§2・§7 の禁止事項にあたるため不採用）。

## Risks / Trade-offs

- [GitHub Licensee が MIT として認識しない] → 標準 MIT 本文を改変せずに配置し、`[verify]` タスクで著作権行と本文を機械検証する。マージ後に `gh repo view --json licenseInfo` でも確認可能。
- [`package.json` の JSON 構文崩れ] → `node -e` で JSON パースと `license === "MIT"` を `[verify]` タスクで検証する。
- [OpenSpec 由来スキルの帰属誤改変] → 変更対象をルート 3 ファイル（`LICENSE`・`package.json`・`README.md`）と課題管理ファイルに限定し、`.agents/`・`.claude/`・`.github/`・`.hermes/`・`skills/`・`examples/` に触れない。
- [GitHub Issue #30 本文と pre-issue の乖離] → `gh issue edit 30` 実行後に `gh issue view 30 --json title,body` で `docs/issues/ISS-0030-CHORE.md` の本文と突合し、`evidence/3.4/` に証跡を残す。
- [ローカル検証環境のツール差] → `openspec`・`npm run verify:examples`・Node 単体テストの実行可否を確認し、不足ランタイムがある場合は証跡に明記したうえで PR の `PR pre-review sync` CI でフル検証する。

## Migration Plan

1. ルートに `LICENSE` を作成する。
2. ルート `package.json` に `"license": "MIT"` を追加し、JSON 妥当性と `LICENSE` を検証する。
3. ルート `README.md` 末尾に `## License` セクションを追加し、リンクと記載範囲をレビューする。
4. `docs/issues/ISS-0030-CHORE.md` を更新し、`docs/roadmap.md` / `docs/roadmap.ja.md` を再生成し、GitHub Issue #30 の本文を同期する。
5. `openspec validate add-repository-license --strict`、`roadmap --check`、`glossary --check`、`npm run verify:examples`、`npm test`、`evidence --check --change add-repository-license` で統合検証する。
6. **ロールバック**: 追加した `LICENSE` を削除し、`package.json`・`README.md`・`docs/issues/ISS-0030-CHORE.md` を revert したうえで roadmap を再生成する。コード・データ移行はない。
