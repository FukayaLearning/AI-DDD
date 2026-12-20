<!-- ai-ddd-translation: source=ISS-0034-FEATURE.md sha256=6a74d35d3ab7448d45f01f6f5d3fc0c2ebfb87fadb3dc908ff1e6b533bf56cce locale=ja -->

# ISS-0034-FEATURE: master への PR マージ時に Issue とロードマップを自動クローズする

## 要求

プルリクエストが `master` にマージされたとき、AI エージェントに依存しない決定論的な CI パイプラインによって、紐づく Issue とロードマップを自動でクローズ・更新したい。

## 課題

- 現在は PR を `master` にマージした後、pre-issue の `status` を `done` に更新し、GitHub Issue をクローズし、`docs/roadmap.md` / `docs/roadmap.ja.md` を再生成し、OpenSpec 変更を archive する作業を、後続コミット（例: PR #33 後の `c98202c`）で手動または AI により行っている。
- 手動や AI 実行に依存すると、`status` の陳腐化、GitHub Issue のクローズ漏れ、ロードマップの不一致、マージ後コミット手順のばらつきが発生するリスクがある。
- `.github/workflows/` にはレビュー前チェック（`pr-check.yml`）しかなく、マージ後の自動クローズパイプラインが存在しない。

## 期待する姿

- PR が `master` にマージされたタイミングで、決定論的な GitHub Actions パイプライン（およびそこから呼び出す CLI コマンド / スクリプト）が自動実行される。
- 対象の `ISS-<NNNN>-<TYPE>` と active な change を決定論的に特定し、当該 PR の change を archive し、pre-issue の `status` を `done` に更新し、派生翻訳ファイルを再刻印し、`docs/roadmap.md` / `docs/roadmap.ja.md` を再生成した上で、`Closes #N` を含む後続 PR を `master` 向けに作成・マージして GitHub Issue をクローズする。
- PR 作成前は `openspec archive` ではなく `openspec sync` を実施し、レビュー指摘を `openspec update change` で対応できるようにする。
- マージ後の Issue・ロードマップのクローズ処理に AI エージェントの呼び出しを一切要しない。
- 失敗や曖昧さがある場合は、リポジトリ状態を壊さずに明確に通知する。

## パラメーター

* [x] 1. パイプラインのトリガーと実行方式: 選択肢A（`pull_request: types: [closed]` かつ `merged == true` で決定論的 `ai-ddd` CLI を実行。当人 PR のチャット Approve を含むレビュー承認はマージ前の運用ゲートとする）
  * [x] 選択肢A: `pull_request: types: [closed]` かつ `github.event.pull_request.merged == true` をトリガーに GitHub Actions を起動し、決定論的スクリプト／`ai-ddd` サブコマンドを実行する(推奨:マージ直後に動き、PR メタデータに直接アクセスでき、ロジックを Actions 外でも再利用・テストできるため)
  * [ ] 選択肢B: `master` への `push` をトリガーにし、マージコミットメッセージや差分から処理する(備考:直接マージも拾えるが、PR メタデータの取得に追加の API 呼び出しが必要になる)
  * [ ] 選択肢C: PR 内でクローズ用編集を必須にし、`pr-check.yml` で検証のみ行う(備考:マージ後の bot コミットは不要だが、マージ前に人間／AI へ作業負担が残る)
* [x] 2. マージされた PR から対象の `ISS-<NNNN>-<TYPE>` を特定する方法: 選択肢A（PR 差分の `openspec/changes/<change>/` と `proposal.md` の `Issue:` 行を最優先し、change が無い PR のみ PR 本文／タイトルの `ISS-<NNNN>-<TYPE>` や `Closes #N` にフォールバックする）
  * [x] 選択肢A: PR 差分内の `openspec/changes/<change>/`（archive 除く）と `proposal.md` の `Issue:` 行を最優先で解析し、ない場合は PR 本文／タイトルの `ISS-<NNNN>-<TYPE>` や `Closes #N` にフォールバックする(推奨:既存のトレーサビリティ規約を再利用しつつ、ドキュメントのみの PR にも対応できるため)
  * [ ] 選択肢B: PR タイトル／本文の `Closes #N` や `ISS-<NNNN>-<TYPE>` のみ解析する(備考:単純だが、記載漏れがあると自動クローズが動かない)
  * [ ] 選択肢C: ブランチ名（例: `feat/issue-11-...`）のみから抽出する(備考:ブランチ命名の揺れに弱い)
* [x] 3. 更新した pre-issue と再生成したロードマップを `master` に反映する方法: 選択肢B（`Closes #N` を本文に含めた `master` 向け自動後続 PR を作成し、auto-merge 有効時は `--auto`、未保護ならそのままマージする）
  * [ ] 選択肢A: `contents: write` 権限を持つトークンで後続の `chore(issues): ...` コミットを `master` へ直接 push する(推奨:1 回の自動処理で完了する。ブランチ保護が bot／GitHub App を許可するかの確認が必要)
  * [x] 選択肢B: `master` 向けの自動後続 PR を作成し、任意で auto-merge を有効化する(備考:厳格なブランチ保護を回避せずに済むが、マージごとに PR が 1 件増える)
  * [ ] 選択肢C: `GITHUB_TOKEN` で GitHub Issue のみクローズし、ファイル更新は手動コミットに委ねる(備考:マージ後に `docs/issues/` と `docs/roadmap*.md` が古いまま残る)
* [x] 4. OpenSpec 変更の archive（`openspec archive`）を同じマージ後パイプラインに含めるか: 選択肢A（PR 作成前に `openspec sync` を実施し、マージ後に当該 PR に紐づく active な change のみ `--skip-specs` 相当で archive する）
  * [x] 選択肢A: `change:` が設定されており active のままの場合、同じマージ後ステップで該当 PR 分のみ archive まで実行する(推奨:`status: done` と `openspec/changes/archive/` の整合を保ち、`c98202c` と同じ運用をそのまま自動化できるため)
  * [ ] 選択肢B: `openspec archive` はスコープ外とし、`status: done` 更新・ロードマップ再生成・GitHub Issue クローズのみ行う(備考:スコープは小さいが、active な変更が手動 archive まで残る)
* [x] 5. Issue が紐づかない PR や複数 Issue が参照される PR の扱い: 選択肢C（マッチしたすべての Issue・change を順番に自動クローズ・archive する。0 件の場合は正常スキップする）
  * [ ] 選択肢A: 0 件なら情報ログを出して正常スキップし、複数件または曖昧な場合は `master` を変更せず失敗（または PR コメント通知）する(推奨:Issue なしの保守 PR を許容しつつ、誤った一括クローズを防げるため)
  * [ ] 選択肢B: 0 件でもワークフローを失敗させる(備考:軽微なタイポ修正や hotfix など Issue なしの PR を妨げる)
  * [x] 選択肢C: マッチした Issue をすべて自動でクローズする(備考:言及しただけの関連 Issue を誤クローズするリスクがある)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/34
- 合意日: 2026-12-20
