---
id: ISS-0011-CHORE
status: proposed
category: LOC
agreed: 2026-11-30
change: english-base-root-docs
source: https://github.com/FukayaLearning/AI-DDD/issues/11
title: Make root repository docs English-base with supported-language siblings
title_ja: リポジトリ自身のドキュメントを英語基調にし、サポート言語派生（.ja.md 等）を整備する
---

# ISS-0011-CHORE: リポジトリ自身のドキュメントを英語基調にし、サポート言語派生（.ja.md 等）を整備する

## 要求

AI-DDD リポジトリ自身のドキュメント各種を英語基調（`en` を基調言語とした文書）に統一し、サポート対象言語（まずは日本語 `ja`）のドキュメントを `~.<lang>.md`（例: `~.ja.md`）として派生生成・維持できるようにしたい。旧 `ISS-0013-CHORE`（`docs/issues/ISS-*.md` の英語基調化と `.ja.md` 派生）のスコープも本課題に統合する。

## 課題

- `docs/concept.md`・`docs/glossary.md`・`docs/roadmap.md` は英語基調 + `.ja.md` 派生だが、リポジトリ内の他の主要ドキュメントは言語方針が不統一である。
- ルートの `openspec/specs/*/spec.md`（11 仕様）のうち、7 仕様は日本語のみ、2 仕様は日英混在、2 仕様は英語のみで、`.ja.md` 派生が存在しない。
- `docs/issue-rules.md` と `docs/issues/ISS-*.md` は英語ファイル名の中に日本語本文が入っている。また `loadIssueFiles` が `docs/issues/*.md` をすべて読むため、`ISS-*.ja.md` を置くと `roadmap --check` が失敗する。
- `README.md` にも `.ja.md` がない。
- 翻訳元（基調文書）の SHA-256 刻印と陳腐化検査（`ai-ddd verify` 等のセルフ検査）がルート自身に適用されていない。
- `docs/glossary.ja.md` 等の一部に残っている「英語マスター」表記も「英語基調（基調文書）」へ整理する必要がある。

## 期待する姿

- AI-DDD リポジトリ自身の対象ドキュメントを英語基調（`<name>.md`）に統一し、サポート対象言語（まずは `ja`）を `<name>.<lang>.md` として併置し、`ai-ddd i18n stamp` による翻訳元 SHA-256 刻印を行う。
- `docs/issues/ISS-*.md` の言語・派生規則（`.ja.md` 等の派生ファイル除外を含む）を `issue-roadmap` 仕様と `roadmap --check` に組み込む。
- ルートリポジトリ自身に対して翻訳の欠落・陳腐化を機械検査できる状態にする（`ISS-0013-CHORE` で整備済みの基調言語＋サポート言語の仕組みと連携する）。

## パラメーター

* [x] 1. ルートの `README.md` / `AGENTS.md` / `CLAUDE.md` / `docs/issue-rules.md` のうちどこまでを英語基調＋サポート言語派生（`.ja.md`）の対象に含めるか: 選択肢B（`openspec/specs/**`・`docs/issue-rules.md`・`docs/issues/ISS-*.md`・`README.md`・`AGENTS.md`・`CLAUDE.md` を対象）
  * [ ] 選択肢A: `openspec/specs/**`・`docs/issue-rules.md`・`docs/issues/ISS-*.md`・`README.md` を対象にし、`AGENTS.md`/`CLAUDE.md` は英語のみ維持する(推奨:人間向け文書は母国語レビュー可能にしつつ、AI 向け指示の二重管理と意味ドリフトを避けられるため)
  * [x] 選択肢B: 選択肢A に加え、`AGENTS.md`/`CLAUDE.md` もサポート言語派生（`.ja.md`）の対象に含める(備考:AI 向け指示の翻訳が二重管理になり、意味ドリフトのリスクがある)
  * [ ] 選択肢C: `openspec/specs/**` と `docs/` 配下のみを対象にし、`README.md` は英語のみとする(備考:日本語話者が入口文書を読みにくくなる)
* [x] 2. 既存の `docs/issues/ISS-*.md`（日本語本文）を英語基調化する方法: 選択肢B（既存 21 ファイルを一括で英語基調化し、`.ja.md` 派生を追加）
  * [ ] 選択肢A: 既存ファイルは日本語のまま祖父条項とし、新規・変更時から英語基調＋`.ja.md` に移行する（`loadIssueFiles`/`roadmap --check` は派生ファイルを除外し、派生側は front-matter を持たず翻訳ハッシュを刻印する）(推奨:差分ノイズとレビュー負荷を低く抑えつつ新規の一貫性を保てるため)
  * [x] 選択肢B: 既存の全 `docs/issues/ISS-*.md` を一括で英語基調化し、`.ja.md` 派生を追加する(備考:一時的に大規模な翻訳差分が発生する)
* [x] 3. 翻訳の再現性を担保する方策: 選択肢A（`docs/glossary.md` / `docs/glossary.ja.md` を基準訳語集とし、機械検査＋人間レビューで担保）
  * [x] 選択肢A: `docs/glossary.md` / `docs/glossary.ja.md` を基準訳語集として参照し、用語整合を機械検査＋人間レビューで担保する(推奨:既存の用語集と連携して訳語の揺れを抑えられるため)
  * [ ] 選択肢B: AI 翻訳に任せて SHA-256 ハッシュ刻印（陳腐化検出）のみ行う(備考:訳語の揺れを機械的に防げない)
* [x] 4. ルートリポジトリ自身へのセルフ検査方式（`ISS-0013-CHORE` の多言語設定との連携）: 選択肢A（ルートに `locale: { base: "en", supported: ["ja"] }` と docs 限定セルフ検査プロファイルを持つ）
  * [x] 選択肢A: ルートに基調言語 `en`・サポート言語 `["ja"]` の設定を持ち、docs/i18n/roadmap に限定したセルフ検査プロファイルで検証する(推奨:ルートは 4 層コード構造ではないため誤検出を避けつつ、製品と同じ仕組みで翻訳陳腐化を検出できるため)
  * [ ] 選択肢B: `ai-ddd verify` とは別にルート専用スクリプトで検査する(備考:製品 CLI と検査ロジックが二重管理になる)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/11
- 合意日: 2026-11-30（2026-12-19 に旧 `ISS-0013-CHORE` の per-issue 英語基調化スコープを統合し、リポジトリ全体の英語基調化＋サポート言語派生へ改訂）
