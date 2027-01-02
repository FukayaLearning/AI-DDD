<!-- ai-ddd-translation: source=../../../../specs/issue-roadmap/spec.md sha256=36e6631745541082b5a57740097c184713cdb2a249bd4a19e63066ca10dc4f8d locale=ja -->

## ADDED Requirements

### Requirement: AI Sub-Issue provenance and delegated agreement semantics
`src/roadmap.js` は任意の `origin`（`human` | `ai-sub-issue`、既定 `human`）、`parent`、`delegated_at` フィールドを解析しなければならない（SHALL）。`origin` が `ai-sub-issue` の場合、`agreed` は空でなければならず（違反時は `[Misrepresented Human Agreement]`）、`delegated_at` は `YYYY-MM-DD`、`parent` は循環なく人間合意済みの祖先へ辿れなければならず、`status: ready` では `[Undecided Parameters]` を引き続き適用しなければならない（MUST）。ロードマップの `Agreed` 列には `delegated:<date>` を描画する。

#### Scenario: Misrepresented agreement and valid delegated Sub-Issue
- **GIVEN** `agreed: 2027-01-02` を持つ `ai-sub-issue` と、空 `agreed`・妥当な `delegated_at`・人間の親を持つ `ai-sub-issue`
- **WHEN** `checkRoadmap` と `renderRoadmap` を実行したとき
- **THEN** 前者は `[Misrepresented Human Agreement]` で失敗し、後者は成功して `Agreed` 列に `delegated:<date>` を表示する

### Requirement: Sub-Issue deduplication, rate caps, and flow reporting
`checkSubIssueCreation` は親の存在確認、完全一致または類似タイトル（Jaccard >= 0.75）の重複拒否、親単位およびループ単位の上限超過時における `escalate: true` を適用しなければならない（SHALL）。`buildIssueFlowReport` と `ai-ddd roadmap --flow` は人間 vs AI Sub-Issue のステータス別件数、親グループ、例外、リンクを集計しなければならない（SHALL）。

#### Scenario: Duplicate and cap checks escalate cleanly
- **GIVEN** 既存の AI Sub-Issue を持つ人間の親課題
- **WHEN** `checkSubIssueCreation` が類似タイトルまたは `maxPerParent` / `maxPerLoop` 超過を検査したとき
- **THEN** 重複参照または `escalate: true` とともに `allowed: false` を返す
