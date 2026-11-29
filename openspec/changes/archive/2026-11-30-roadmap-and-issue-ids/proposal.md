# Proposal

Issue: ISS-0010-FEATURE

## Why

着手する課題を GitHub Issue だけに依存すると、Issue の変更・削除で実施根拠と再現性が失われる。また、単一の `roadmap.md` に Status を持たせると、別々の課題を扱うブランチ同士で同じファイルを編集して競合する。課題ID に作業種別を含め、合意済みの課題を 1 課題 1 ファイルでリポジトリ内に記録し、roadmap を生成ビューにすることで、合意の証跡をコミットに載せつつ、並行作業での競合をなくす。

## What Changes

- 課題ID を `ISS-<NNNN>-<TYPE>` とする。`NNNN` は GitHub Issue 番号のゼロ埋め 4 桁、`TYPE` は `CHORE` / `FEATURE` / `HOTFIX`。Issue 番号が 4 桁を超えたら `ISS2-...` 名前空間へ移行する。
- 合意済み課題を `docs/issues/ISS-<NNNN>-<TYPE>.md` に 1 課題 1 ファイルで記録する。front-matter に `id` / `status` / `category` / `agreed` / `change` / `source` を持つ。Status は `ready` / `proposed` / `review` / `done` / `hold` / `rejected`。
- `docs/roadmap.md`（英語マスター）と `docs/roadmap.ja.md` を `docs/issues/` から生成する。`done` / `rejected` は roadmap に出さない。
- `ai-ddd roadmap --write --target <dir>` で roadmap を生成し、`ai-ddd roadmap --check --target <dir>` で ID 形式・重複・front-matter の値域・`change` の存在・proposal の `Issue:` 行・既存 `REQ-` / `SCN-` / `UT-` / `IT-` との衝突・roadmap の鮮度を検査する。`docs/issues/` が無いプロジェクトではスキップする。
- proposal.md の `# Proposal` 直後に `Issue: ISS-<NNNN>-<TYPE>` の 1 行を置く規約を追加する。
- 課題と要求は 1:1 とし、1 要求は N 個の `REQ-` を持つ。独立した要求が出たら課題を分割する。
- 既存 8 件の Issue タイトルを新しい ID に更新し、`docs/issues/` に per-issue ファイルを作成する。旧 ID（`ISS-QUAL-003` など）は破棄する。
- Rank は GitHub ラベル（`rank:critical` / `rank:high` / `rank:medium` / `rank:low`）で管理し、ID・per-issue ファイル・roadmap には持たない。
- **BREAKING**: 課題ID の形式が `ISS-<TYPE>-<NNN>` から `ISS-<NNNN>-<TYPE>` に変わる。旧 ID は破棄する。

## Capabilities

### New Capabilities
- `issue-roadmap`: 課題ID 体系、`docs/issues/` の per-issue ファイル、front-matter、roadmap の生成と検査、合意の証跡、既存課題の移行を定義する。

### Modified Capabilities
- `cli-installer`: `ai-ddd roadmap --write` / `--check` サブコマンドを追加する。
- `traceability`: トレース連鎖の起点に ISS を追加し、proposal.md の `Issue:` 行と `docs/issues/` の整合を検査する。

## Impact

- **Code**: `src/cli.js`（`roadmap` サブコマンドの分岐とヘルプ）、新規 `src/roadmap.js`（front-matter 解析・roadmap 生成・検査）、`tests/`（roadmap の単体・結合テスト）。
- **Docs**: `docs/issues/`（新規、既存 8 課題分）、`docs/roadmap.md` / `docs/roadmap.ja.md`（生成物）、`AGENTS.md` / `CLAUDE.md`（運用規約）、`README.md`（CLI 使用法）。
- **GitHub**: 既存 8 件の Issue タイトル更新、`rank:*` ラベルの作成（リポジトリ外の作業）。
- **Out of scope**: `ddd-driven` テンプレートへの `Issue:` 行の展開、生成プロジェクトへの roadmap テンプレート配布、per-issue ファイルの ja 翻訳。
