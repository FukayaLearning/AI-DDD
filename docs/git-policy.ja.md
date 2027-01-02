<!-- ai-ddd-translation: source=git-policy.md sha256=7883e52ade12c91946fdfbca2051b3ffd6732f8fa63e4e77f790dddfb14b7914 locale=ja -->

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
