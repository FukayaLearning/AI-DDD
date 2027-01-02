<!-- ai-ddd-translation: source=issue-rules.md sha256=ccd26879b7c574cf6245b31bc74600ac308690d80a0f0b0c4603de1e2091ceaf locale=ja -->

# GitHub Issue / pre-issue ルール

この文書は、AI-DDD における GitHub Issue と pre-issue（`docs/issues/ISS-*.md`）の運用ルールを定める。機械検査の仕様は `openspec/specs/issue-roadmap/spec.md` を参照する。

## 1. 役割分担

- **GitHub Issue** = 確定前の想法・アイデア・検討の場。人間が起票する。
- **pre-issue** = 人間が明示的に「登録・更新」を指示した課題の記録。`docs/issues/ISS-<NNNN>-<TYPE>.md` に 1 課題 1 ファイルで置く。
- pre-issue の追加コミットが合意の証跡。GitHub Issue は補助情報（変更・削除されうる）。
- 人間が GitHub Issue と pre-issue の登録・更新を指示した場合、**その指示自体が合意**である。AI が独自に「未合意」と判断して pre-issue を省いてはならない。
- 課題ID は GitHub Issue 番号から採番する（`ISS-<NNNN>-<TYPE>`）。`TYPE` は起票時に付与し、以後凍結する。

## 2. GitHub Issue と pre-issue の同期

- pre-issue を追加・更新したら、対応する GitHub Issue の**本文**も同じ内容に更新する。コメント追加だけで済ませない。
- GitHub Issue 本文の「パラメーター」も pre-issue と同じ形式・番号に揃える。
- GitHub Issue のタイトルは `ISS-<NNNN>-<TYPE>: <title_ja>` とする。
- PR 作成前は `openspec archive` ではなく `openspec sync` を実行し、レビュー指摘を `openspec update change` で対応できるようにする。
- PR が `master` にマージされたら、`.github/workflows/post-merge-close.yml` が `ai-ddd roadmap --close` を実行し、当該 PR の active change の archive、pre-issue の `status: done` 更新、派生翻訳ファイル（`.ja.md` 等）の再刻印、`docs/roadmap.md` / `docs/roadmap.ja.md` の再生成、`Closes #N` 付き後続 PR の作成を行う。

## 3. pre-issue の front-matter

```yaml
---
id: ISS-<NNNN>-<TYPE>
status: ready | proposed | review | done | hold | rejected
category: BUG | QUAL | DOC | LOC | ARCH | TOOL
agreed: YYYY-MM-DD
change: <change-name>   # proposed 以降で必須
source: https://github.com/<owner>/<repo>/issues/<NNNN>
title: <English title>
title_ja: <日本語タイトル>
---
```

- `rank` は持たない。優先度は GitHub ラベルで管理する。
- `status` が `ready` の間は、決定前のパラメーターを残したままでもよい。ただし着手時にパラメーターを決定する。

## 4. パラメーターの書き方

課題の可変要素は `## パラメーター` セクションにまとめる。決定前のパラメーターは**開いたまま** `* [ ]` で書き、通し番号を振る。各パラメーターの下に選択肢を `* [ ]` で並べ、推奨・備考を選択肢内に書く。AI が勝手に `[x]` にして決定済みにしてはならない。

```markdown
## パラメーター

* [ ] 1. パラメーター１の内容
  * [ ] 選択肢A: 選択肢Aの内容(推奨:～のため)
  * [ ] 選択肢B: 選択肢Bの内容(備考:注意点やデメリットがもしあれば)
  * [ ] 選択肢C: 選択肢Cの内容(備考:注意点やデメリットがもしあれば)
* [ ] 2. パラメーター２の内容
  * [ ] 選択肢A: ...
```

人間が決定したら、パラメーター行と選んだ選択肢を `[x]` にし、パラメーター行に決定値を書く。選ばなかった選択肢は `[ ]` のまま残し、検討経緯を保持する。

```markdown
* [x] 1. パラメーター１: 選択肢A（決定値の要約）
  * [x] 選択肢A: 選択肢Aの内容(推奨:～のため)
  * [ ] 選択肢B: 選択肢Bの内容(備考:...)
```

- 番号は `## パラメーター` セクション内で 1 から振る。
- 推奨は 1 つの選択肢に `(推奨:理由)` として書き、他の選択肢には必要に応じて `(備考:...)` を書く。
- コメントで返答するときは「1.」のように番号で参照する。Issue をまたぐ場合は `ISS-0005-CHORE#1` のように Issue ID と組み合わせる。
- 決定は人間が行う。AI は選択肢と推奨を提示するまでに留める。

## 5. パラメーターの決定

- パラメーターの決定は人間が行う。
- 人間が明示的に決定したときだけ、パラメーター行と選んだ選択肢を `[x]` にする。
- 決定済みのパラメーターも `## パラメーター` に残す。別の決定セクションを作ってはならない。
- AI が新しいパラメーターを決定済みにしてはならない。

## 6. 起票・更新の手順

1. 人間の指示から対象 Issue を列挙する。
2. 既存の `docs/issues/` と突合し、欠落を確認する。
3. GitHub Issue を起票（または本文を更新）する。
4. pre-issue を追加（または更新）する。
5. `ai-ddd roadmap --write --target .` で roadmap を再生成する。
6. `ai-ddd roadmap --check --target .` で検査する。
7. chore コミットで記録する。

## 7. 禁止事項

- 人間の指示を AI の判断で狭めること。
- 「未合意」を理由に、指示された pre-issue を省くこと。
- パラメーターを勝手に `[x]` にすること。
- GitHub Issue の本文を更新せず、コメントだけで済ませること。
- パラメーターの決定値を AI が新設すること。

## 8. HOOTL AI Sub-Issue（`origin: ai-sub-issue`）

- トップレベルの Issue および親 EPIC／リリースゴールは人間が起票する。将来アイデアは優先度付けまで GitHub Issue のみに留める。
- 人間合意済みの親ゴールの下で、HOOTL は以下の任意 front-matter を持つアクティブな子 pre-issue（`1 Issue = 1 Requirement = 1 Change`）を起票できる。
  - `origin: ai-sub-issue`
  - `parent: ISS-<NNNN>-<TYPE>`（循環なく人間合意済みの祖先へ辿れること）
  - `delegated_at: YYYY-MM-DD`
  - `agreed:` **空でなければならない**（`agreed` は人間合意専用。値が入ると `[Misrepresented Human Agreement]` で失敗し、ロードマップには `delegated:<date>` を表示する）。
- `status: ready` の AI Sub-Issue でも `[Undecided Parameters]` は厳格に適用される。非ブロッキングな外部細部は `ISS-0058` の暫定デフォルト／TODO で解消する。
- 起票前に `node bin/ai-ddd.js loop sub-issue-check --run-id <id> --parent <ISS-...> --title "<text>"` を実行し、兄弟重複（正規化完全一致／Jaccard >= 0.75）および親単位・ループ単位上限を確認する。
- 課題流入・進行中・完了・ブロック・例外は `node bin/ai-ddd.js roadmap --flow [--run-id <id>]` で観測する。

## 9. 参照

- `openspec/specs/issue-roadmap/spec.md`: ID・status・category・roadmap の機械検査
- `AGENTS.md` / `CLAUDE.md`: エージェントのルーティングと Git 運用
- `docs/roadmap.md` / `docs/roadmap.ja.md`: 生成されるロードマップ
