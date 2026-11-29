# test-specification Specification

## Purpose
設計段階で試験計画を立案し、結合テスト仕様書（正常系＋体系的に導出した異常系）と単体テスト仕様書を維持することで、カバレッジ達成ではなく仕様・設計の検証をテストの目的とする。

## Requirements

### Requirement: Test plan artifact at design time
`ddd-driven` の変更は、`specs` と `design` の完了後かつ `tasks` の前に `test-plan.md` を作成 MUST する。試験計画は、対象範囲、試験レベル（単体・結合）、試験環境、開始・終了条件、非機能試験の要否、および本変更で追加・変更・廃止する試験ケース ID の一覧を含め MUST する。

#### Scenario: Tasks are blocked until the test plan exists
- **GIVEN** `proposal`・`specs`・`design` が完了し `test-plan.md` が未作成の変更
- **WHEN** `openspec status --change <name>` を実行する
- **THEN** `test-plan` が作成可能（ready）、`tasks` が未解決依存（blocked）として表示される

### Requirement: Integration test specification with normal-path cases
各 capability の結合テスト仕様書は、すべての Scenario について、GIVEN を前提条件、WHEN を操作手順、THEN を期待結果とする正常系 `IT-` ケースを 1 件以上定義 MUST する。各ケースは利用者が観測できる振る舞い（画面・応答・永続化結果）を期待結果として記載する。

#### Scenario: Scenario becomes an integration test case
- **GIVEN** `SCN-ORD-001-01`（有効な下書き注文の作成）
- **WHEN** 結合テスト仕様書を作成する
- **THEN** 前提条件・操作手順・期待結果がシナリオの GIVEN/WHEN/THEN と対応する `IT-` ケースが存在し、配布形態の実バイナリ／コンテナ／ライブラリに対して実行される

### Requirement: Systematic abnormal-path derivation
結合テスト仕様書は capability ごとに異常系導出チェックリスト（入力値の境界・不正値、不正な状態遷移、外部依存の障害〈タイムアウト・拒否・利用不可〉、永続化障害、重複・競合操作、対象未存在、ロケール別表示）の全項目について、`IT-` ケースを定義するか、非該当理由を明記 MUST する。各ケースには適用した試験設計技法を記載する。

#### Scenario: Unaddressed checklist item is rejected
- **GIVEN** 結合テスト仕様書で「外部依存の障害」項目にケースも非該当理由も記載されていない
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、未対応のチェックリスト項目と仕様書ファイルを報告する

#### Scenario: External dependency failure is tested end-to-end
- **GIVEN** 決済サービスが拒否応答を返すよう設定した結合テスト環境
- **WHEN** 利用者が下書き注文を確定する
- **THEN** 結合テストは画面にエラーが表示され注文が `Draft` のまま保存されていることを検証する

### Requirement: Unit test specification per design element
単体テスト仕様書は、層・モジュールごとに設計要素（値オブジェクト、集約の不変条件と状態遷移、集約のカプセル化、Factory の生成/再構築分離、Entity の同一性、ドメインイベントのライフサイクル、マッパー、ゲートウェイのエラー変換、Presentation の分岐）を列挙し、各 `UT-` ケースについて試験設計技法・入力・期待結果・期待結果の根拠（対応する `REQ`/`SCN` または設計判断）を記載 MUST する。

#### Scenario: Unit test case documents its rationale
- **GIVEN** `Quantity` 値オブジェクト（1..100）
- **WHEN** 単体テスト仕様書を作成する
- **THEN** 境界値分析により 0・1・100・101 を入力とする `UT-` ケースが、期待結果と根拠となる要求 ID とともに記載される

### Requirement: Coverage as an exit criterion, not the objective
試験計画の終了条件は、全試験ケースの合格、トレーサビリティ検査の合格、C1 100% の 3 条件をすべて含め MUST する。試験仕様書に対応しないテスト（ケース ID を持たないテスト）は、カバレッジ計上の有無にかかわらず違反として報告 MUST する。

#### Scenario: Coverage-only test without a test case ID
- **GIVEN** 分岐を通過させるだけでケース ID を持たない単体テストが存在する
- **WHEN** `ai-ddd verify --target <dir>` を実行する
- **THEN** コマンドは終了コード 1 で失敗し、試験仕様書に紐付かないテストを報告する

### Requirement: Model integrity test cases
各リファレンス実装は、集約および値オブジェクトのカプセル化、Factory の新規生成と再構築の分離、Entity の同一性比較、値オブジェクトの自己検証、およびドメインイベントのライフサイクルを検証する `UT-` ケースを保持 MUST する。これらを欠く coverage-only のテストは違反として報告 MUST する。

#### Scenario: External mutation and forged value objects are rejected
- **GIVEN** 集約または値オブジェクトの不正な外部構築・書き換えを試みるテスト
- **WHEN** 単体テストを実行する
- **THEN** 言語の可視性・型・ファクトリ検証のいずれかにより拒否され、テストがその拒否を検証している

#### Scenario: Creation and reconstitution are tested separately
- **GIVEN** `Order` の新規生成 API と再構築 API
- **WHEN** 新規生成（`Draft`・`version = 0`・イベント空に固定）と、永続化状態（`Confirmed`/`Cancelled`・`version`）からの再構築および不変条件違反の再構築を試みる
- **THEN** 新規生成では遷移後状態の直接指定ができず、再構築では不変条件違反（不正な明細・負の `version` 等）が拒否され、整合する再構築のみが未発行イベント空で成功することをテストが検証している

#### Scenario: Domain-event lifecycle is verified
- **GIVEN** 確定または取消後の集約
- **WHEN** イベント発行経路または記録のみの方針を検証する
- **THEN** 発行経路では発行後のイベントクリアが、記録のみの方針では仕様・設計の宣言がテストまたは検証で確認されている

#### Scenario: Entity identity equality is verified
- **GIVEN** 同一 `OrderId` を持つが状態の異なる 2 つの `Order`
- **WHEN** 等価性を検証する
- **THEN** 同一性比較により等しいと判定され、全属性比較による不一致が発生しないことをテストが検証している

### Requirement: Verification claims are backed by captured evidence
When a task asserts that schema validation, tests, coverage, traceability, or drift checks passed, the change SHALL include `evidence/<task-id>/result.txt` with the exact command and exit code, or `review.md` with per-file observations for non-executable checks. Prose-only assertions in `tasks.md` or commit messages SHALL NOT be accepted as verification evidence.

#### Scenario: Executable verification claim has captured output
- **GIVEN** a `[verify]` task claiming `npm test`, `ai-ddd verify`, `ai-ddd trace --check`, or `npm run verify:examples` passed
- **WHEN** the evidence directory is inspected
- **THEN** `result.txt` contains the exact command, its output, and the exit code, and `README.md` records the task commit and checked files

#### Scenario: Context verification claim has per-file observations
- **GIVEN** a `[verify]` task claiming specification leakage, ubiquitous-language consistency, or archive structure was checked
- **WHEN** the evidence directory is inspected
- **THEN** `review.md` lists each viewpoint and each file's expected and observed result, with any regex commands used for the check
