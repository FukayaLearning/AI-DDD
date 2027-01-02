<!-- ai-ddd-translation: source=../../proposal.md sha256=e7df33f8a81e0a60d95e7f2fad9b3836048a8757447d4b680d1bb20186d861b5 locale=ja -->

# 提案

Issue: ISS-0060-FEATURE

## 背景

HOOTL 自律運用において、AI が発見した不具合や後続課題の Sub-Issue は、人間合意済みの親ゴールの下で起票されなければならず、AI の起動を人間合意と偽装したり、`[Undecided Parameters]` を回避したり、重複起票や連鎖的な暴走起票を引き起こしたりしてはならない。

## 変更内容

- `src/roadmap.js` を拡張し、任意の `origin`（`human` | `ai-sub-issue`）、`parent`、`delegated_at` の解析と検証（`[Invalid Origin]`、`[Misrepresented Human Agreement]`、`[Invalid Delegated Date]`、`[Invalid Parent Issue]`、`[Parent Cycle]`）を追加する。AI Sub-Issue の `Agreed` 列には `delegated:<date>` を表示し、`status: ready` に対する `[Undecided Parameters]` は厳格に維持する。
- `checkSubIssueCreation`（親存在確認、正規化一致／Jaccard >= 0.75 による兄弟タイトル重複判定、親単位／ループ単位上限とエスカレーション）および `buildIssueFlowReport`（人間 vs AI 件数・ステータス別・親別・例外・リンク集計）を `src/roadmap.js` に追加する。
- `src/cli.js` に `ai-ddd roadmap --flow [--run-id <id>]` および `ai-ddd loop sub-issue-check --run-id <id> --parent <ISS-...> --title <text>` を追加する。
- `docs/issue-rules.md`（およびスタンプ済み `.ja.md`）と `skills/loop-hootl/SKILL.md`（ルートおよび全4例へ同期）を更新する。
- `tests/roadmap.test.mjs` および `tests/loop.test.mjs` を拡張し、検証証跡を記録する。

## 機能

### 変更機能

- `issue-roadmap`: 任意の AI Sub-Issue 来歴（`origin`、`parent`、`delegated_at`）、委任表記でのロードマップ描画、厳格な `[Undecided Parameters]` 維持、重複排除／件数上限、課題フローレポート。
- `loop-engineering`: `ai-ddd loop sub-issue-check` ガードレールと HOOTL スキルでの委任 Sub-Issue 運用記述。

## 影響範囲

- 変更モジュール: `src/roadmap.js`、`src/cli.js`、`docs/issue-rules.md`（`.ja.md`）、`skills/loop-hootl/SKILL.md`（ルート＋4例）、`tests/roadmap.test.mjs`、`tests/loop.test.mjs`。
- 後方互換: 既存の人間起票 pre-issue の挙動は変化しない。
