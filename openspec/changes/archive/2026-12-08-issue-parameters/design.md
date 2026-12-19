# Design

## Context

- `docs/issue-rules.md` は pre-issue の書き方を定め、`## 未決` と `## 決定事項` を別セクションとして扱っている（[docs/issue-rules.md](../../../docs/issue-rules.md)）。
- 17 件の pre-issue が `## 未決` を持ち、`ISS-0005-CHORE` と `ISS-0010-FEATURE` は `## 決定事項` も持つ。
- `ISS-0022-FEATURE` はタイトル・本文に「未決」を含み、`docs/roadmap.ja.md` はその `title_ja` を生成する。
- `ai-ddd roadmap --check` は front-matter・roadmap・proposal の `Issue:` 行を検査するが、`## 未決` / `## パラメーター` の見出しは解析しない（[src/roadmap.js](../../../src/roadmap.js)）。
- `feat/issue-parameters` は `feat/project-glossary`（PR #26）から分岐し、`ISS-0005-CHORE` の最新状態を含む。

## Goals / Non-Goals

**Goals:**

- 課題の可変要素を `## パラメーター` に統一し、決定前後で同じセクションを使う。
- パラメーター行に決定値を書き、選択肢の `[x]` と対応させる。
- リポジトリ内の規約文書・pre-issue・生成 roadmap の用語を揃える。

**Non-Goals:**

- `ai-ddd roadmap --check` にパラメーターの機械検査を追加する（`ISS-0022-FEATURE` の範囲）。
- archive 済み change の文書を書き換える。
- GitHub Issue 本文の一括同期を、人間の確認なしに実施する。

## Decisions

### D1: `## 未決` と `## 決定事項` を `## パラメーター` に統合する

課題の可変要素はすべて `## パラメーター` に置き、決定済みかどうかを各項目の `[x]` で表す。

- 理由: 「未決」という見出しは決定後も残り、未決定と決定済みの区別が読み取りにくい。パラメーターは課題の変数要素であり、決定はその値であるため、1 つのセクションで対応が追える。
- 代替案: `## 未決` と `## 決定事項` を併存（対応が分離するため不採用）、`## 未決` だけを `## パラメーター` に改名して決定事項を別に残す（同じ問題が残るため不採用）。

### D2: パラメーター行に決定値を書く

決定済みのパラメーターは次の形式にする。

```markdown
## パラメーター

* [x] 1. <パラメーター名>: <決定値>（選択肢X）
  * [x] 選択肢A: ...
  * [ ] 選択肢B: ...
```

- 理由: パラメーター行だけを見れば決定値が分かり、選択肢の `[x]` を残せば検討経緯と代替案も追える。
- 代替案: 選択肢の `[x]` のみ（パラメーター行だけでは決定値が分からないため不採用）、パラメーター行のみ（代替案が失われるため不採用）。

### D3: 未決定のパラメーターは開いたままにする

未決定のパラメーターは `* [ ] N. <パラメーター名>` とし、選択肢を `* [ ]` で並べる。人間が決定したときだけ、パラメーター行と選んだ選択肢を `[x]` にする。

- 理由: `docs/issue-rules.md` の「AI が勝手に `[x]` にしない」原則を維持する。
- 代替案: すべて `[x]` にする（人間の決定を偽装するため不採用）。

### D4: 適用範囲はリポジトリ全体

`docs/issue-rules.md`、全 pre-issue、`AGENTS.md`、`CLAUDE.md`、`README.md`、`ISS-0022-FEATURE` のタイトル・本文を更新し、roadmap を再生成する。archive 済み change は履歴として変更しない。

- 理由: 用語の揺れを残さず、次の Issue #6 の pre-issue を最初から `## パラメーター` で書ける。
- 代替案: 新規課題のみ新用語（既存課題との揺れが残るため不採用）、archive も書き換える（履歴の再現性を損なうため不採用）。

### D5: GitHub Issue 本文は確認後に同期する

pre-issue を更新した後、対応する GitHub Issue 本文の `## 未決` を `## パラメーター` に更新する。既存 Issue の一括更新は外向き変更のため、実施前に人間の確認を得る。Issue #27 は起票時から `## パラメーター` を使う。

- 理由: `docs/issue-rules.md` §2 は GitHub 本文の同期を求めるが、外向き変更は無断で行わない。
- 代替案: 同期しない（規約と GitHub 本文の揺れが残るため不採用）、コメントで差分を残す（本文更新の原則に反するため不採用）。

### D6: spec は変更しない（`skip_specs: true`）

`ai-ddd roadmap --check` はパラメーター見出しを解析しないため、観測可能な振る舞いは変わらない。`.openspec.yaml` に `skip_specs: true` を設定する。

- 理由: 文書・テンプレートの規約変更であり、仕様の振る舞いを変えない。仕様を捏造しない。
- 代替案: `issue-roadmap` にパラメーター要件を追加（機械検査のない規範を仕様に置くことになり、ISS-0022 の範囲と重複するため不採用）。

## Risks / Trade-offs

- [一括改名の取りこぼし] → `grep -rn '未決'` で残存を確認し、意図的に残す箇所（archive・出典の履歴）を明示する。
- [GitHub 本文の同期漏れ] → pre-issue を正とし、人間の確認後に `gh issue edit` で本文を更新する。
- [ISS-0022 のタイトル変更による roadmap の差分] → `ai-ddd roadmap --write` で再生成し、`--check` で鮮度を確認する。
- [PR #26 との競合] → `feat/issue-parameters` は `feat/project-glossary` から分岐しており、`ISS-0005-CHORE` の最新状態を含む。PR #26 のマージ後に base を master へ切り替える。
- [履歴の書き換え] → archive 済み change は変更しない。ISS-0010 の本文にある過去の「未決」参照は、現行規約に合わせて「パラメーター」に更新するが、archive はそのままにする。

## Migration Plan

1. `docs/issue-rules.md` の見出し・説明・禁止事項を `パラメーター` に更新する。
2. `docs/issues/*.md` の `## 未決` / `## 決定事項` を `## パラメーター` に統合し、決定済みの値を明記する。
3. `AGENTS.md` / `CLAUDE.md` / `README.md` の「未決」表現を更新する。
4. `ISS-0022-FEATURE` の `title` / `title_ja` / 本文を更新する。
5. `ai-ddd roadmap --write --target .` で roadmap を再生成し、`--check` で確認する。
6. GitHub Issue 本文は人間の確認後に同期する（本 change の PR では pre-issue を正とする）。
7. ロールバック: 文書の変更を revert し、roadmap を再生成する。コード・データ移行はない。
