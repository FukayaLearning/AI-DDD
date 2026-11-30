# Design

## Context

- リポジトリには `.github/workflows/` がなく、CI は未設定。
- `ai-ddd roadmap --check` は `docs/issues/` の課題ファイル、active change の proposal `Issue:` 行、`docs/roadmap.md` / `docs/roadmap.ja.md` の鮮度を検査する。
- `docs/roadmap.md` / `docs/roadmap.ja.md` は `docs/issues/` から生成される。base ブランチ側で `docs/issues/` が更新されると、PR ブランチの生成物と競合しうる。
- GitHub のデフォルトブランチは `master`。PR の base は `master`。
- `ship` はハーネスのスキルでありリポジトリ内のファイルではない。リポジトリ側の指示は `AGENTS.md` / `CLAUDE.md` / `README.md` と `skills/ddd-workflow/SKILL.md`。

## Goals / Non-Goals

**Goals:**
- レビュー前に base ブランチの取り込みが必要かどうかを機械的に判定する。
- 生成 roadmap の再生成と鮮度を機械的に担保する。
- PR 時に同期漏れ・生成物の陳腐化・テスト失敗を CI で落とす。
- 開発者向けの手順を文書化する。

**Non-Goals:**
- CI が base ブランチを自動で merge して PR ブランチへ push する機能。
- roadmap の生成形式や列構成の変更。
- リポジトリ全体の CI 整備（本変更は pre-review gate に限定する）。

## Decisions

### D1: `roadmap --check` に `--base <ref>` を追加する

既存の `ai-ddd roadmap --check` に `--base <ref>` を足す。`--base` がない場合は従来どおり roadmap 検査のみ。

- 理由: 生成物の鮮度検査と base 同期検査は同じ「レビュー前ゲート」に属する。新コマンドを増やすより surface が小さい。
- 代替案: 新サブコマンド `ai-ddd pre-review`（コマンドが増えるため不採用）。

### D2: base 同期は `git merge-base --is-ancestor` で判定する

`git -C <dir> merge-base --is-ancestor <ref> HEAD` が成功すれば、現在のブランチは `<ref>` を含む。失敗すれば behind とみなす。

- 理由: Git ネイティブで決定的。ネットワーク不要（ref は事前に fetch 済みであることが前提）。
- 代替案: `git rev-list --count <ref>..HEAD`（件数比較は解釈が増える）、commit hash の直接比較（base が進むと壊れる）。

### D3: CI は失敗させる。自動 merge/push はしない

PR 時に base を取り込み、検査・再生成・テストを実行し、失敗したら PR を落とす。CI が PR ブランチを書き換えることはしない。

- 理由: 自動 merge は競合を隠し、PR ブランチを CI が勝手に変更する。人間が取り込んで解決する方が安全で、レビューの手戻りも説明しやすい。
- 代替案: CI が `git merge origin/<base>` して push（write 権限と副作用が大きいため不採用）。

### D4: 生成物の陳腐化は `--write` + `git diff --exit-code` で検出する

CI で `ai-ddd roadmap --write --target .` を実行し、`git diff --exit-code` で差分があれば失敗させる。

- 理由: `docs/issues/` を変更したのに roadmap を再生成していない PR を確実に落とせる。`--check` の鮮度検査と同じ結論を、より明示的なメッセージで出せる。
- 代替案: `--check` のみ（失敗理由が「stale」と出るが、再生成の必要性が伝わりにくい）。

### D5: ワークフローのトリガーと前提

`.github/workflows/pr-check.yml` は `pull_request`（`opened` / `synchronize` / `reopened`）で実行する。`actions/checkout` は `fetch-depth: 0`、`actions/setup-node` で Node 22 を用意し、`git fetch origin ${{ github.base_ref }}` の後に検査する。

- 理由: PR の更新ごとに同期漏れを検出できる。base の最新を取り込むために full fetch が必要。
- 代替案: `push` トリガー（PR 以外の push でも走るが、base が不明なため不採用）。

### D6: Git 管理下でないターゲットはスキップする

`--base` 指定時、対象が Git リポジトリでなければ base 検査をスキップし、roadmap 検査の結果のみで終了する。base ref が存在しない場合は明示的に失敗する。

- 理由: 生成プロジェクトは Git 管理下でない場合がある。`openspec/config.yaml` の Git 規約とも整合する。
- 代替案: 常に失敗（非 Git プロジェクトを壊すため不採用）。

### D7: 文書は AGENTS.md / CLAUDE.md / README.md に置く

レビュー前の手順（base の fetch / merge、`roadmap --write`、`roadmap --check --base`）を 3 文書に追記する。CI が最終的な強制手段。

- 理由: 開発者が手元で同じ検査を再現できる。CI だけだと失敗理由が遅れて分かる。
- 代替案: CI のみ（手元での再現性が下がるため不採用）。

## Risks / Trade-offs

- [CI の実行時間] → roadmap 検査と再生成を先に実行し、テストはその後。npm キャッシュを使う。
- [base ref が未 fetch] → CI は `git fetch origin <base>` を実行。ローカルでは `git fetch origin` を先に実行するよう文書化する。
- [PR ブランチが behind] → CI は失敗し、取り込みを促す。意図どおり。
- [生成物の競合] → 再生成で解消し、CI の `git diff --exit-code` が未コミットの再生成を検出する。
- [ワークフローの権限] → read-only。PR ブランチへの push はしない。
- [非 Git ターゲット] → `--base` を無視して roadmap 検査のみ。挙動を文書化する。

## Migration Plan

1. `src/cli.js` / `src/roadmap.js` に `--base` を追加し、テストを追加する。
2. `.github/workflows/pr-check.yml` を追加する。
3. `AGENTS.md` / `CLAUDE.md` / `README.md` に手順を追記する。
4. データ移行は不要。
5. ロールバック: ワークフローを削除し、`--base` フラグを戻す。

## Open Questions

- ローカルでの base 名を `origin/master` 固定にするか、プロジェクト設定から読むか。現状は `origin/master` を例として文書化し、CI は `github.base_ref` を使う。
