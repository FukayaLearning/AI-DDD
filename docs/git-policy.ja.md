<!-- ai-ddd-translation: source=git-policy.md sha256=cb1c9c3a57103ab78240f7ca95a1715afdb0e3e4a5322d3588fbde94ea5d7094 locale=ja -->

# Git ベースブランチおよびマージ方針

本文書は AI-DDD のベースブランチ設定、マージコミットのトレーサビリティ方針、およびソロ/チームのブランチ保護ガイドを定める（出典: `ISS-0009-FEATURE`）。

## 1. ベースブランチ設定

- 正本となるベースブランチは `ai-ddd.config.json` の `git.baseBranch` に記録する（本リポジトリ: `master`）。
- `ai-ddd init --base-branch <name>` でベースブランチを記録する（対話モードは検出された Git デフォルトブランチを初期値とし、非 Git 環境では `master` にフォールバックする）。
- `ai-ddd pr-scope` は `--base` 省略時に `origin/<git.baseBranch>` を、`ai-ddd loop init` は `<git.baseBranch>` を使用する。
- `FukayaLearning/AI-DDD` の GitHub `default_branch` は `master` である（確認済み）。

## 2. マージコミット方針と実行者トレーサビリティ

| マージ方式 | `author` | `committer` | マージ実行者を追跡できるか | 方針 |
| :--- | :--- | :--- | :--- | :--- |
| Merge commit | マージ実行者 | `web-flow` | はい | **推奨** |
| Squash merge | PR 作成者 | `web-flow` | いいえ | 非推奨 |
| Rebase merge | PR 作成者 | `web-flow` | いいえ | 非推奨 |

- GitHub の `squash_merge_commit_message` は `COMMIT_MESSAGES` を維持する（長い PR 本文で履歴を汚すため `PR_BODY` は設定しない）。
- ベースブランチへの PR マージは **マージコミット** を使用し、`author` が承認・マージ実行者と一致するようにする。
- **マージコミット件名の最小情報形式**:
  ```text
  <summary> (ISS-<NNNN>-<TYPE>, Change: <change>)
  ```
  例: `Add base branch policy (ISS-0009-FEATURE, Change: base-branch-and-merge-policy)`。

## 3. ブランチ保護（ソロ運用 vs チーム運用）

- **ソロ運用（本リポジトリ推奨 — `ISS-0009-FEATURE` Option B）**: 必須承認レビュー数は設定しない（ソロ運用では追加の承認者が存在しないため）。以下のみを有効化する:
  - 必須ステータスチェック: `pre-review-sync`（`strict: true`）
  - force push 禁止（`allow_force_pushes: false`）
  - ブランチ削除禁止（`allow_deletions: false`）
- **チーム運用**: 上記に加え、チームのレビュー方針に応じた必須承認レビュー数（`required_approving_review_count >= 1`）を有効化する。

### ソロ向けブランチ保護の適用手順（GitHub 上の人間アクション）

リポジトリ管理者権限で以下のコマンドを手動実行する:

```bash
gh api --method PUT repos/FukayaLearning/AI-DDD/branches/master/protection \
  --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["pre-review-sync"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF
```

## 4. ブランチ戦略・バッチ例外・HOOTL マージ権限（`ISS-0057-FEATURE`）

- **GitFlow 形式のブランチ進行（`ISS-0057#1` Option B、`ISS-0057#3` Option A）**:
  - `feature/*` / `hotfix/*` / `chore/*` は 1 変更を含み、`develop`（または内部 `epic/*`）へマージする。
  - `develop` は `release/*` ブランチの作成元である。
  - `release/*` が `<git.baseBranch>`（`master`）向け `HOTL` バッチ PR の **最終人間レビュー単位** であり、`epic/*` は内部統合ブランチとする。
- **バッチ PR スコープ例外（`ISS-0057#2` Option A、`#6` Option A）**:
  - 複数変更 PR が `ai-ddd pr-scope` を通過できるのは、head ブランチが `git.batchBranchPatterns`（既定 `["epic/*", "release/*"]`）に一致し、**かつ** `loop:batch` / `batch:hotl` ラベル（`--batch-label`）または有効な `Mode: HOTL|HOOTL` + `Review-Unit:` PR 本文メタデータがある場合に限る。
  - 例外許可時は `[Batch Branch Scope]` と情報サマリー `[Batch PR Size Summary]` を出力する。
  - 自動生成された `chore/close-issue-*` フォローアップ PR は複数のアーカイブ済み変更（`archive/...`）のみであれば `[Post-Merge Archive Scope]` で許可される（アクティブ変更が混在する場合は失敗）。
- **逐次 `openspec sync` タイミング（`ISS-0057#7` Option A）**:
  - 仕様競合を小さく解決するため、各 feature を `epic/*` または `release/*` にマージする前に feature ごとに `openspec sync` を実行する。
- **モード連動 post-merge フォローアップ PR（`ISS-0057#5` Option A）**:
  - `HITL` / `HOTL` のフォローアップ PR は人間マージ待ちで残し、`HOOTL` のみ `git.postMergeFollowupMerge.HOOTL` が `"auto"` の場合に自動マージを許可する。
- **HOOTL ベースブランチマージ権限（`ISS-0057#4` Option A — 唯一の正本）**:
  - `<git.baseBranch>` への自律マージは `git.hootlMergePolicy`（`enabled`、`requireStrictCi`、`auditLogPath`）に従い、厳格自動ゲートの全通過と監査ログ記録を必須とする（既定 `enabled: false`）。
