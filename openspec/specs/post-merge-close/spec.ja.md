<!-- ai-ddd-translation: source=spec.md sha256=9ae824b94d10a0f8406ad27ede1e1974152978b8a26e55f3988de05178f9a9e2 locale=ja -->

# post-merge-close 仕様

## 目的

プルリクエストが `master` にマージされたとき、AI エージェントに依存せず、決定論的に OpenSpec 変更の archive、紐づく pre-issue の `done` 化、派生翻訳ファイルの再刻印、ロードマップ再生成、`Closes #N` 付き後続 PR の作成を行う。

## 要件

### Requirement: 決定論的なマージ後ターゲット特定
`ai-ddd roadmap --close` は、マージされた PR の変更ファイル一覧（`openspec/changes/<change>/`、`archive/` 除く）と `proposal.md` の `Issue:` 行を最優先で解析し、紐づく `ISS-<NNNN>-<TYPE>` / `ISS2-<NNNN>-<TYPE>` と active な OpenSpec 変更を特定しなければならない（MUST）。変更された `proposal.md` から Issue ID が 0 件だった場合のみ、PR タイトルおよび本文の `ISS-` / `ISS2-` ID または GitHub クローズキーワード（`Closes #N` / `Fixes #N` / `Resolves #N`）へフォールバックしなければならない（MUST）。複数の Issue や変更が一致した場合はすべて順番に処理しなければならない（MUST）。0 件一致の場合は終了コード 0 で `skipped: true` を報告しなければならない（MUST）。

#### Scenario: 変更差分の proposal が対象 Issue と変更を特定する
- **GIVEN** マージされた PR が `Issue: ISS-0034-FEATURE` を含む `openspec/changes/my-change/proposal.md` を変更している
- **WHEN** `ai-ddd roadmap --close` を実行する
- **THEN** PR 本文に依存せず `my-change` と `ISS-0034-FEATURE` を選択する

#### Scenario: change 差分がない PR は PR タイトルと本文へフォールバックする
- **GIVEN** マージされた PR に `openspec/changes/` 配下のファイルがなく、本文に `Closes #34` を含む
- **WHEN** `ai-ddd roadmap --close` を実行する
- **THEN** GitHub Issue #34 を `docs/issues/` の `ISS-0034-FEATURE` へ解決する

#### Scenario: 複数一致した Issue と変更はすべて処理される
- **GIVEN** マージされた PR が別々の Issue に紐づく 2 つの active change を変更している
- **WHEN** `ai-ddd roadmap --close` を実行する
- **THEN** 両方の change が archive され、両方の Issue が順番に `done` になる

#### Scenario: Issue 非紐づけ PR は正常にスキップされる
- **GIVEN** マージされた PR が active change にも Issue ID／クローズキーワードにも一致しない
- **WHEN** `ai-ddd roadmap --close` を実行する
- **THEN** ファイル変更を行わず `skipped: true` を報告し、終了コード 0 で終了する

### Requirement: マージ後の archive・Issue クローズ・翻訳再刻印・ロードマップ再生成
一致した各対象について、`ai-ddd roadmap --close` は `openspec/specs/` を変更せずに active change ディレクトリを `openspec/changes/archive/<YYYY-MM-DD>-<change>/` へ移動し、base issue の front-matter `status:` を `done` に更新し（既に `done` / `rejected` のものは変更しない）、派生翻訳ファイル（`.ja.md` 等）を最新 SHA-256 ハッシュで再刻印し、`docs/roadmap.md` と `docs/roadmap.ja.md` を再生成しなければならない（MUST）。`--dry-run` 指定時はファイル変更を行わず計画を出力しなければならない（MUST）。

#### Scenario: active change が archive され Issue が done になる
- **GIVEN** active change `my-change` と、スタンプ済み `.ja.md` を持つ `docs/issues/ISS-0034-FEATURE.md`（`status: review`）がある
- **WHEN** `ai-ddd roadmap --close --date 2026-12-20` を実行する
- **THEN** `openspec/changes/my-change` が `openspec/changes/archive/2026-12-20-my-change` へ移動し、`status` が `done` になり、`ISS-0034-FEATURE.ja.md` が再刻印され、`docs/roadmap.md` / `docs/roadmap.ja.md` から除外される

#### Scenario: 既存の archive 先がある場合は上書きせず部分更新も起こさず失敗する
- **GIVEN** 1 件目の archive 先は空きで、2 件目の archive 先（`openspec/changes/archive/2026-12-20-<change>`）が既に存在する 2 つの一致 change がある
- **WHEN** `ai-ddd roadmap --close --date 2026-12-20` を実行する
- **THEN** いかなる change の移動・Issue 更新・翻訳再刻印・ロードマップ再生成も行わずに終了コード 1 で失敗する

#### Scenario: dry run はファイル変更を行わない
- **GIVEN** 有効な対象 change と Issue が存在する
- **WHEN** `ai-ddd roadmap --close --dry-run --json` を実行する
- **THEN** 計画されたアクションを出力し、全ファイルを変更しない

### Requirement: マージ後の GitHub Actions 後続 PR パイプライン
リポジトリは `pull_request`（`types: [closed]`, `branches: [master]`）かつ `merged == true` で起動し、`chore/close-issue-*` ブランチをスキップする `.github/workflows/post-merge-close.yml` を備えなければならない。`ai-ddd roadmap --close` が差分を生んだ場合、ワークフローは `roadmap --check` と `verify` で検証し、`chore/close-issue-pr-<PR_NUMBER>` にコミットし、クローズ対象の各 GitHub Issue 番号について `Closes #<N>` を含む `master` 向け後続 PR を作成し、`allow_auto_merge` が `true` なら `--auto` で（未保護なら直接）マージしなければならない。後続 PR の状態が `MERGED` と確認された場合、`GITHUB_TOKEN` によるマージでは `Closes #N` の自動クローズが発火しないため、ワークフローは `githubIssueNumbers` の全件に対して `gh issue close` を明示実行しなければならない。

#### Scenario: マージ後ワークフローが検証済みの後続 PR を作成する
- **GIVEN** `ISS-0034-FEATURE` に紐づく PR が `master` へマージされる
- **WHEN** `.github/workflows/post-merge-close.yml` が実行される
- **THEN** `ai-ddd roadmap --close` と各種チェックを実行し、`chore/close-issue-pr-<N>` を push し、`Closes #34` を含む後続 PR を作成する

#### Scenario: bot マージ済みの後続 PR が紐づく GitHub Issue を明示クローズする
- **GIVEN** `github-actions[bot]` により後続 PR が `MERGED` と確認される
- **WHEN** `.github/workflows/post-merge-close.yml` のマージステップが完了する
- **THEN** `githubIssueNumbers` の各 Issue 番号に対して `gh issue close` を明示実行する

#### Scenario: 遅延マージされた後続 PR が未クローズの GitHub Issue を明示クローズする
- **GIVEN** `chore/close-issue-*` の後続 PR が `--auto` やブランチ保護で `OPEN` のまま残り、後日 `master` へマージされる
- **WHEN** そのフォローアップ PR の `pull_request` `closed` イベントが発火する
- **THEN** `close-issues-after-followup-merge` ジョブが後続 PR 本文の `Closes #<N>` を読み取り、新たな後続 PR を作成せずに `OPEN` のままの Issue をクローズする

### Requirement: Mode-aware post-merge follow-up merge policy
`ai-ddd roadmap --close` はマージ済み PR メタデータから `Mode: <HITL|HOTL|HOOTL>` を検出（既定 `HITL`）して `reviewMode` と `followupMergePolicy`（`HITL`/`HOTL` は `"human"`、`HOOTL` は `"auto"`）を返さなければならず（MUST）、`post-merge-close.yml` は `"auto"` の場合のみ自動マージする。

#### Scenario: HITL or HOTL merged PR leaves follow-up PR for human merge
- **GIVEN** `HITL` または `HOTL` を示すマージ済み PR
- **WHEN** `ai-ddd roadmap --close --json` を実行する
- **THEN** `followupMergePolicy` は `"human"` となり自動マージしない

#### Scenario: HOOTL merged PR permits automatic follow-up merge
- **GIVEN** `Mode: HOOTL` を指定したマージ済み PR
- **WHEN** `ai-ddd roadmap --close --json` を実行する
- **THEN** `reviewMode` は `"HOOTL"`、`followupMergePolicy` は `"auto"` となる
