# Design

## Context

- 現在のリポジトリには `docs/issues/` も `docs/roadmap.md` も存在しない。課題ID は GitHub Issue のタイトルにのみ存在し、リポジトリ内に `ISS-` の参照はゼロ。
- ルートは `spec-driven` スキーマを使用し、`openspec/specs/` は日本語で書かれている。生成プロジェクトは `ddd-driven` スキーマを使う。
- `ai-ddd` はゼロ依存の Node.js CLI（[src/cli.js](../../../src/cli.js)）。`trace` は生成プロジェクトの `openspec/specs/` を走査し、`REQ-[A-Z]{2,5}-\d{3}` などのプレフィックス固定の正規表現で ID を解析する（[src/tracer.js](../../../src/tracer.js)）。
- ルートの `openspec/specs/` の Requirement 見出しは `REQ-` ID を持たないため、`ai-ddd trace --check --target .` はルートで失敗する。ISS 検査を `trace` に同居させるとルートで使えない。
- ルートには `ai-ddd.config.json` がないため、`ai-ddd verify` の翻訳必須チェックは走らない。

## Goals / Non-Goals

**Goals:**
- 合意済み課題を 1 課題 1 ファイルでリポジトリ内に記録し、合意の証跡をコミットに載せる。
- 並行ブランチでの Status 変更が同じファイルを編集しないようにする。
- roadmap を生成ビューにし、手編集の競合を排除する。
- 課題ID を機械検証可能にし、既存 `REQ-` / `SCN-` / `UT-` / `IT-` と衝突させない。
- CLI の `roadmap` サブコマンドを、roadmap を持たない生成プロジェクトでも安全にスキップさせる。

**Non-Goals:**
- `ddd-driven` テンプレートへの `Issue:` 行の展開。
- 生成プロジェクトへの roadmap テンプレート配布。
- per-issue ファイル本文の英語化（front-matter の `title` のみ英語）。
- GitHub Projects やラベル同期の自動化。

## Decisions

### D1: 1 課題 1 ファイル（フラット）+ front-matter

`docs/issues/ISS-<NNNN>-<TYPE>.md` をフラットに置き、Status は front-matter の `status` で持つ。

- 理由: 単一 roadmap 表は、別々の課題を扱うブランチ同士で同じファイルを編集して競合する。フラットな per-issue ファイルなら、Status 変更はそのファイル 1 行で済み、他の課題と競合しない。
- 代替案: ディレクトリで Status を表す（`TODO/` / `DOING/` / `DONE/`）。パス移動が発生し、リンクや生成物が追従する必要があるため不採用。

### D2: roadmap は生成ビュー

`ai-ddd roadmap --write` が `docs/issues/` から `docs/roadmap.md` と `docs/roadmap.ja.md` を生成する。手編集は禁止し、`--check` が鮮度を検証する。

- 理由: 生成物の競合は再生成で機械的に解消できる。手編集の台帳をなくす。
- 代替案: roadmap を手で維持（競合するため不採用）、roadmap をコミットしない（人間がブラウザで読めないため不採用）。

### D3: `ai-ddd roadmap` を `trace` と分離

`roadmap --write` / `--check` を新しいサブコマンドにする。

- 理由: ルートの specs は `REQ-` ID を持たず、`trace --check` に ISS 検査を同居させるとルートで必ず落ちる。roadmap 検査は独立した関心事。
- 代替案: `trace --check` に追加（ルートで使えないため不採用）、`verify` に追加（verify は生成プロジェクト向けの重い検査で、roadmap の任意性と合わないため不採用）。

### D4: 課題ID と採番

`ISS-<NNNN>-<TYPE>`。`NNNN` は Issue 番号のゼロ埋め 4 桁、`TYPE` は起票時に付与して凍結。10000 以降は `ISS2-<NNNN>-<TYPE>`。

- 理由: Issue 番号は GitHub が自動採番し衝突しない。Type は作業種別で、起票時に決められる。4 桁ゼロ埋めで辞書順が安定する。
- 代替案: Type 別の連番（手作業の max+1 が必要で衝突しやすい）、Rank を ID に含める（優先度変更で ID が動く）。

### D5: front-matter の最小パーサ

ゼロ依存を維持するため、`key: value` 形式のスカラーだけを読む最小パーサを `src/roadmap.js` に実装する。配列やネストは扱わない。

- 理由: 依存追加を避け、壊れた front-matter は明示的にエラーにする。
- 代替案: YAML ライブラリを追加（ゼロ依存の CLI 方針に反するため不採用）。

### D6: 言語

`docs/roadmap.md` は英語マスター、`docs/roadmap.ja.md` は日本語版として生成する。per-issue ファイルの front-matter は `title`（英語）と `title_ja`（日本語）を持ち、本文は日本語でよい。

- 理由: 項目 4 A（英語マスター + ja）を満たしつつ、Issue 本文の英語化を避ける。
- 代替案: per-issue 本文も英語マスター（翻訳コストが大きい）、日本語一本（項目 4 A に反する）。

### D7: Rank は GitHub ラベル

`rank:critical` / `rank:high` / `rank:medium` / `rank:low` を GitHub ラベルで管理し、ID・ファイル・roadmap には持たない。

- 理由: 優先度は計画属性で変動する。ID に埋めると参照と証跡が陳腐化する。
- 代替案: roadmap の列に持つ（GitHub ラベルと二重管理になるため不採用）。

### D8: 移行

既存 8 件の Issue タイトルを新しい ID に更新し、`docs/issues/` に 8 ファイルを作成する。旧 ID は破棄し、対応表は残さない。

- 理由: リポジトリ内に旧 ID の参照はゼロで、移行は Issue タイトルの書き換えとファイル追加だけ。
- 代替案: 旧 ID を併記（表記が二重になるため不採用）、対応表を残す（項目 12 C に反する）。

### D9: 検査の範囲

`roadmap --check` は ID 形式・重複・front-matter 値域・`change` の存在・proposal の `Issue:` 行・既存 ID との衝突・roadmap の鮮度を検査する。`docs/issues/` が無ければスキップする。

- 理由: ルートでは roadmap を強制し、生成プロジェクトでは任意にする（項目 8 C）。
- 代替案: `docs/issues/` を必須にする（roadmap を使わない生成プロジェクトを壊すため不採用）。

## Risks / Trade-offs

- [生成 roadmap の再生成競合] → `--check` が鮮度を検証し、競合時は `--write` で再生成する運用にする。
- [front-matter パーサの制約] → 配列・ネスト・複数行を扱わない。壊れた値は明示的にエラーにし、黙って無視しない。
- [旧 ID の追跡不能] → リポジトリ内に旧 ID の参照はゼロ。GitHub のタイトル変更履歴のみが記録。必要なら本 design.md に旧 ID を注記できる（未決）。
- [`ISS2-` の桁数] → `ISS2-10000-...` のように 4 桁を超える番号を許容する。正規表現は `ISS2-\d{4,}-(CHORE|FEATURE|HOTFIX)`。
- [8 件の Issue タイトル更新] → 外向きの変更。移行タスクでまとめて実施し、変更内容を記録する。

## Migration Plan

1. `docs/issues/` を作成し、既存 8 件の per-issue ファイルを追加する。
2. `ai-ddd roadmap --write` で `docs/roadmap.md` と `docs/roadmap.ja.md` を生成する。
3. 既存 8 件の Issue タイトルを新しい ID に更新する（#5〜#12）。
4. `rank:*` ラベルを作成する。
5. `AGENTS.md` / `CLAUDE.md` / `README.md` に運用規約と CLI 使用法を追記する。
6. ロールバック: コード変更は revert 可能。Issue タイトルは手動で戻せる。`docs/issues/` と roadmap は削除可能。

## Open Questions

- per-issue ファイル本文の言語（日本語のままか、英語マスターにするか）。
- `ISS2-` の切り替え条件（`ISS2-0001-...` か `ISS2-10000-...` か）。
- 旧 ID の注記を本 design.md に残すか。
