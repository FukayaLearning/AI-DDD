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

## 決定事項（推奨）
- 新規課題は英語マスター + `.ja.md` 兄弟で登録する。
- 既存 8 件は日本語のまま祖父条項とし、変更時に英語化する。
- `loadIssueFiles` / `roadmap --check` はロケール兄弟（`.ja.md` など）を除外する。
- ja 兄弟は front-matter を持たず、`ai-ddd i18n stamp` でハッシュを刻印する。

## 未決
（2026-12-02 時点の推奨決定。実装時に見直す。）
- [x] 既存 8 件の扱い: **推奨 B**（新規は英語マスター＋ja、既存は日本語のまま祖父条項とし、変更時に英語化する）

## 出典
- 起票元: `ISS-0010-FEATURE` の未決（per-issue ファイルの言語）
- 合意日: 2026-12-02
