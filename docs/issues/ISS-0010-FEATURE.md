---
id: ISS-0010-FEATURE
status: proposed
category: QUAL
agreed: 2026-11-30
change: roadmap-and-issue-ids
source: https://github.com/FukayaLearning/AI-DDD/issues/10
title: docs/roadmap.md and issue ID system, verified by ai-ddd
title_ja: docs/roadmap.md と課題ID 体系を整備し、ai-ddd で検査する
---

# ISS-0010-FEATURE: docs/roadmap.md and issue ID system, verified by ai-ddd

## 要求

着手する課題をリポジトリ内で管理したい。Issue を変更の起点にしたくない。何の種類の課題かを番号からわかるようにしたい。

## 課題

- 課題を管理する場所がない。GitHub Issue は人間が起票し、内容も変更・削除されうるため、実施根拠を Issue に依存すると再現性が失われる。
- Issue 番号だけでは課題の種類が人間に伝わらない。
- 検討中の想法と、合意済みで着手してよい課題が同じ場所に混ざる。
- 単一の `roadmap.md` に Status を持たせると、別々の課題を扱うブランチ同士で競合する。

## 住み分け

- GitHub Issue = 確定前の想法・アイデア・検討の場。人間が起票する。
- `docs/issues/ISS-<NNNN>-<TYPE>.md` = 人間が明示的に「着手してよい」と合意したものだけ。検討中の情報はファイルを作らない。
- 合意のシグナルは、チャットまたは Issue コメントでの明示的な実行指示とする。
- per-issue ファイルの追加コミットが合意の証跡。Issue は出典としての補助情報（変更・削除されうるため）。
- `docs/roadmap.md` は `docs/issues/` から生成されるビューであり、手編集しない。生成物なので競合は再生成で解消する。
- 課題は要求に昇華できていない途中段階の情報。対話で磨き上げて要求に昇華させる。

## 期待する姿

### 課題ID

`ISS-<NNNN>-<TYPE>`

- `NNNN`: GitHub Issue 番号のゼロ埋め 4 桁（例: Issue #10 → `0010`）
- `TYPE`: 作業種別。Issue 起票時に付与し、以後凍結する。
  - `FEATURE`: 利用者から見える振る舞い・能力が増える
  - `HOTFIX`: 既存の振る舞いの不具合を修正する
  - `CHORE`: それ以外（文書・翻訳・規約・ツール整備）
- 例: `ISS-0010-FEATURE`
- Issue 番号が 4 桁を超えた場合は `ISS2-...` 名前空間へ移行する。

### Rank（重要度）

- GitHub Issue のラベルで管理する: `rank:critical` / `rank:high` / `rank:medium` / `rank:low`
- ID にも per-issue ファイルにも持たない。優先度は計画属性であり変動するため、ID に埋めると参照と証跡が陳腐化する。

### 正（source of truth）: `docs/issues/`

- フラットなディレクトリに 1 課題 1 ファイルを置く: `docs/issues/ISS-0010-FEATURE.md`
- パスの移動はしない。Status 変更はその課題のファイル 1 行の編集で済むため、他の課題のブランチと競合しない。
- front-matter: `id` / `status` / `category` / `agreed` / `change` / `source` / `title` / `title_ja`
- `status`: `ready` / `proposed` / `review` / `done` / `hold` / `rejected`
- `category`: `BUG` / `QUAL` / `DOC` / `LOC` / `ARCH` / `TOOL`
- `rank` は持たない（GitHub ラベルが正）。
- 本文に 要求・課題・期待する姿・決定・未決 を記録する。

### roadmap（生成物）

- `docs/roadmap.md`（英語マスター）+ `docs/roadmap.ja.md` を `docs/issues/` から生成する。
- 列: `ID` / `Category` / `Title` / `Agreed` / `Change` / `Status`
- `done` と `rejected` は roadmap に出さない。
- `ai-ddd roadmap --write` で生成し、`ai-ddd roadmap --check` で検査する。
- 生成物は手編集しない。競合したら再生成で解消する（`docs/traceability/matrix.md` と同じパターン）。

### トレース連鎖

`ISS-0010-FEATURE --> proposal.md が宣言 --> REQ-<CTX>-NNN --> SCN- --> UT-/IT- --> @implements`

- proposal.md の `# Proposal` 直後に `Issue: ISS-0010-FEATURE` の 1 行を置く。
- 1 課題 = 1 要求 = 1 変更
- 1 要求 = N 要件（`REQ-`）
- 独立した要求が 2 つ出てきたら、課題を分割する

### 検査（`ai-ddd roadmap --check`）

- 別サブコマンドとして新設する（`trace --check` とは分離。ルートの specs は REQ ID を持たないため同居できない）。
- 検査項目:
  - ID 形式（`ISS-` / `ISS2-`）、ファイル名と front-matter の `id` の一致
  - ID の重複
  - `status` と `category` の値域
  - `agreed` の日付形式
  - `proposed` 以降で `change` が存在する
  - proposal.md が宣言する ISS が `docs/issues/` に存在する
  - 既存 `REQ-` / `SCN-` / `UT-` / `IT-` との衝突がない
  - `docs/roadmap.md` が最新である（生成物の鮮度）
- CLI は共通機能として提供し、`docs/issues/` が無いプロジェクトではスキップする。

## 決定事項

- [x] 1. 完了課題: roadmap から外す（`done` / `rejected` は roadmap に出さない）
- [x] 2. チェーン宣言: proposal.md の `# Proposal` 直後に `Issue:` 行
- [x] 3. 検査の置き場所: 別サブコマンド `ai-ddd roadmap --check`
- [x] 4. roadmap の言語: 英語マスター + `roadmap.ja.md`
- [x] 5. roadmap の列構成: `ID` / `Category` / `Title` / `Agreed` / `Change` / `Status`
- [x] 6. Status の値域: `ready` / `proposed` / `review` / `done` / `hold` / `rejected`
- [x] 7. ID の確定タイミング: Issue 起票時に Type を付与し、以後凍結
- [x] 8. 適用範囲: CLI は共通機能、roadmap の利用は任意
- [x] 9. hotfix: Issue を必須にする
- [x] 10. 4 桁超過: `ISS2-...` 名前空間へ移行
- [x] 11. Issue を持たない課題: Issue 起票を必須にする
- [x] 12. 既存 8 件の移行: 旧 ID を破棄し、新 ID のみにする（対応表は残さない）
- [x] 13. 格納方式: `docs/issues/` フラット + front-matter（パス移動なし）
- [x] 14. roadmap の役割: `docs/issues/` から生成されるビュー（手編集しない）
- [x] 15. 合意の証跡: per-issue ファイルの追加コミット

## 議論の経緯（要点）

- 採番主体は 人間 / AI / CLI / GitHub を比較。Number は GitHub の自動採番を採用し、max+1 の手作業と AI の推測を排除した。
- Rank は ID に埋めると優先度変更のたびに ID・参照・コミット済み証跡が動くため不採用。GitHub ラベルへ逃がした。
- 単一 `roadmap.md` に Status を持つとブランチ間で競合するため、1 課題 1 ファイルのフラット構造にした。Status は front-matter の 1 行で、他の課題と競合しない。
- `roadmap.md` は `docs/issues/` から生成するビューにし、手編集の競合を排除した。
- 1 課題 = 1 要求 = 1 変更とし、独立要求が出たら課題を分割する。チェーンを線形にして機械検証と人間レビューを単純化する。

## 未決

- [ ] per-issue ファイルの言語（英語マスター + ja 兄弟を各課題に置くか、roadmap だけ英語 + ja にして per-issue は日本語一本にするか）
- [ ] `ISS2-` の切り替え条件（10000 以降を `ISS2-0001-...` にするか、`ISS2-10000-...` にするか）
- [ ] 旧 ID の注記（項目 12 C は対応表なしだが、`design.md` に旧 ID を 1 行残すか）

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/10
- 合意日: 2026-11-30
- 備考: 合意の証跡は per-issue ファイルの追加コミットに置く（Issue は変更・削除されうるため補助情報）
