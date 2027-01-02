<!-- ai-ddd-translation: source=../../../../specs/review-guide/spec.md sha256=dabf41440ddf629ae17576ccdb1567d3530ae05375a52a41784c9c640bb2f52d locale=ja -->

# review-guide Specification

## 目的

明示コマンドで `docs/reviews/<change>/guide.md` に永続的な人間レビューガイドを生成し、CI 検査と重複させず・GitHub へ自動投稿せず、読む順番・要求とファイルの対応・証跡参照・人間判断に集中したチェックリストを提供する。

## ADDED Requirements

### Requirement: Persistent human review guide generation
`generateReviewGuide` はアクティブ（`openspec/changes/<change>`）およびアーカイブ済み（`openspec/changes/archive/*-<change>`）変更の双方を支援し、`write: true` のとき `docs/reviews/<change>/guide.md` を出力しなければならない（SHALL）。ガイドは Issue/Change メタデータ、読む順番、Requirements/Scenarios、REQ→ファイル対応、証跡インデックス参照（実在時のみリンク）、`.gitattributes` 折りたたみ注記、およびコンパクトな PR 本文案を含み、GitHub へ自動投稿してはならない（MUST）。

#### Scenario: Guide generated for active and archived changes without broken links
- **GIVEN** `proposal.md` と `specs/` を持つアクティブまたはアーカイブ済み変更
- **WHEN** `write: true` で `generateReviewGuide` を実行したとき
- **THEN** 壊れた相対リンク 0 件で `docs/reviews/<change>/guide.md` が生成される

### Requirement: Checklist delegates mechanical checks to CI
生成されるレビューガイドはチェックポイントを **CI-Delegated Mechanical Checks**（スキーマ・翻訳・用語集・ロードマップ・証跡・リンク・層依存・リーク）と **Human-Focused Review Checklist**（仕様意図・UL 精度・業務エッジケース・設計トレードオフ・翻訳の意味）に分離しなければならない（MUST）。

#### Scenario: Guide separates CI-delegated items from human checklist
- **GIVEN** 生成された `docs/reviews/<change>/guide.md`
- **WHEN** チェックポイント節を検査したとき
- **THEN** CI 委任項目と人間向けチェックリストの両見出しが存在する

### Requirement: Explicit review guide CLI invocation
CLI は `ai-ddd review --write --change <name>` および `ai-ddd review guide --change <name>`（`--base`、`--target`、`--json` 対応）を提供し、GitHub PR 本文へ自動投稿してはならない（SHALL NOT）。`ai-ddd review --help` はレビューコマンドの使い方を表示しなければならない（MUST）。

#### Scenario: CLI writes review guide on explicit command
- **GIVEN** アクティブ変更 `sample-change`
- **WHEN** `ai-ddd review --write --change sample-change --target <dir>` または `ai-ddd review guide --change sample-change --target <dir>` を実行したとき
- **THEN** `docs/reviews/sample-change/guide.md` が作成され終了コード 0 で終了する
