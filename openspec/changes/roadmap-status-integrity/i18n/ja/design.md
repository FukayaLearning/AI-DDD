<!-- ai-ddd-translation: source=../../design.md sha256=f4f03782506ef1facbbfa77324efd1ebadc28fbf346136757a08e3644f5d1dc8 locale=ja -->

# 設計

## `src/roadmap.js` のヘルパー
- `findUndecidedParameters(body)`: `## Parameters` または `## パラメーター` セクションを次の `## ` 見出しまで抽出し、最上位の未チェック項目（`/^[-*]\s+\[ \]\s+(.*)$/`）を収集する。インデントされた未選択オプション行（`  * [ ] Option B: ...`）は議論履歴保持のため無視する。
- `classifyChangeLocation(root, change)`: `openspec/changes/<change>`（active）と `openspec/changes/archive/*`（完全一致または `*-<change>` サフィックス、archived）の双方を確認する。

## `checkRoadmap` の規則
- `status === "ready"`: `findUndecidedParameters(issue.body).length > 0` の場合 `[Undecided Parameters]` で失敗させる。
- `status === "proposed" | "review"`: 非空 `change` 必須（既存）。archive のみの場合は `[Archived Change]`、どこにもなければ `[Missing Change Directory]`。
- `status === "done"`: 空の `change` は許容する（ISS-0022-FEATURE#2 選択肢A）。非空で active のみの場合は `[Unarchived Change]`、どこにもなければ `[Missing Change Directory]`。
- `--json` による機械可読出力は既存の CLI 実装で対応済み。

## 既存課題の移行（ISS-0022-FEATURE#3 選択肢A）
- 決定前パラメーターが残る課題（`ISS-0007`、`0008`、`0009`、`0012`、`0018`、`0019`、`0020`）を `status: ready` から `status: hold` へ移行する。
- GitHub 上で決定済みの `[x]` パラメーター（`ISS-0021`、`0023`、`0024`、`0025` および `ISS-0020` の項目 1）を同期し、`.ja.md` を再スタンプする。
- `ISS-0022-FEATURE` 自身を `status: proposed`（Task 2.1 で `review`）へ更新する。
