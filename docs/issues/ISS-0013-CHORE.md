---
id: ISS-0013-CHORE
status: ready
category: LOC
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/13
title: English master for per-issue files with Japanese siblings
title_ja: per-issue ファイルの英語マスター化と ja 兄弟の追加
---

# ISS-0013-CHORE: per-issue ファイルの英語マスター化と ja 兄弟の追加

## 要求
per-issue ファイル（`docs/issues/ISS-*.md`）を英語マスターにし、日本語版を ja 兄弟として併置したい。

## 課題
- 現在は英語名のファイルに日本語本文が入っている。
- `loadIssueFiles` が `docs/issues/*.md` をすべて読むため、`ISS-*.ja.md` を置くと `roadmap --check` が失敗する。
- localization の SHA-256 刻印が未適用。

## 期待する姿
- `ISS-<NNNN>-<TYPE>.md`（英語）と `ISS-<NNNN>-<TYPE>.ja.md`（日本語）を併置する。
- `roadmap --check` が `.ja.md` を除外する。
- `issue-roadmap` spec に言語・兄弟規則を追加する。

## パラメーター

* [ ] 1. 既存 8 件を英語化するか、日本語のまま祖父条項にするか
  * [ ] 選択肢A: 既存 8 件をすべて英語化し、ja 兄弟を追加する(備考:一括変換の chore PR が大きくなり、一時的にレビュー負荷が上がる)
  * [ ] 選択肢B: 既存 8 件は日本語のまま祖父条項とし、新規は英語マスター＋ja、変更時に英語化する(推奨:低 churn で進められ、新規の一貫性を保てるため。`loadIssueFiles`/`roadmap --check` は `.ja.md` を除外し、ja 兄弟は front-matter を持たずハッシュを刻印する)
  * [ ] 選択肢C: すべて日本語のままにする(備考:英語マスターの方針と矛盾する)

## 出典
- 起票元: `ISS-0010-FEATURE` のパラメーター（per-issue ファイルの言語）
- 合意日: 2026-12-02
