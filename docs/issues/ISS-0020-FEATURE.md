---
id: ISS-0020-FEATURE
status: ready
category: QUAL
agreed: 2026-12-02
change:
source: https://github.com/FukayaLearning/AI-DDD/issues/20
title: Verify evidence freshness and reproducibility, and generate index.md
title_ja: evidence の鮮度・再現性を検査し、index.md を生成する
---

# ISS-0020-FEATURE: evidence の鮮度・再現性を検査し、index.md を生成する

## 要求
証跡が現在のコードに対して有効であり、第三者が再実行して同じ結果を得られることを機械で確認したい。

## 課題
- `ai-ddd evidence --check` は README のラベルと check.sh/result.txt の存在だけを見る。
- README の `Commit:` が現在の HEAD の祖先か、そのコミット以降にチェック対象ファイルが変更されていないかを見ていない。
- `check.sh` を再実行して `result.txt` と一致するかを見ていない。
- `change-evidence` 仕様が要求する `evidence/index.md` の存在・網羅性を検査していない。直近の archive 2 件には index.md がない。
- 証跡が古い・再現しない場合、人間レビューでは検出しにくい。

## 期待する姿
- `ai-ddd evidence --check` に以下を追加する:
  - `README.md` の `Commit:` が HEAD の祖先であること。
  - `Commit:` 以降に `Files:` のファイルが変更されていないこと（または変更を許容する明示的な記録）。
  - `evidence/index.md` が全 `[verify]` タスクを網羅すること。
- `ai-ddd evidence --check --reproduce` で各 `check.sh` を実行し、`result.txt` の `EXIT_CODE` と一致するか検査する（重いので opt-in）。
- `ai-ddd evidence --index --change <name>` で `index.md` を生成する。
- 失敗時はタスク ID・ファイル・期待値/実測値を報告する。

## パラメーター

* [ ] 1. `Commit:` 以降の変更をどこまで許容するか（証跡ファイル自身は除く、翻訳は除く等）
  * [ ] 選択肢A: 一切許容しない(備考:翻訳や証跡ファイル自身の更新で不要な失敗になる)
  * [ ] 選択肢B: 証跡ファイル自身と翻訳を除外する(推奨:証跡の再生成と翻訳更新を許容しつつ、対象コードの変更を検出できるため)
  * [ ] 選択肢C: 変更を許容し、警告に留める(備考:陳腐化を見逃す)
* [ ] 2. `--reproduce` の実行環境依存（Docker / Go / Python / Rust）をどう扱うか
  * [ ] 選択肢A: すべての環境で必須にする(備考:ローカルにツールチェーンがない場合に実行できない)
  * [ ] 選択肢B: opt-in とし、ツールチェーン不足時はスキップ理由を明示する(推奨:CI とローカルの差を吸収しつつ、再現性を確認できるため)
  * [ ] 選択肢C: 実行しない(備考:再現性を確認できない)
* [ ] 3. archive 済み変更の index.md を遡及適用するか
  * [ ] 選択肢A: すべて遡及適用する(備考:過去の変更を書き換えるコストが大きい)
  * [ ] 選択肢B: 今後の変更のみ必須にし、過去は祖父条項とする(推奨:現行の証跡を壊さず、今後の品質を上げられるため)
  * [ ] 選択肢C: 遡及適用しない(備考:過去の変更は監査しづらいまま)
* [ ] 4. index.md の列構成
  * [ ] 選択肢A: Task / Commit / Files / Evidence path / Result(推奨:レビュー担当が証跡を一覧でき、既存 README のラベルと対応するため)
  * [ ] 選択肢B: README の全文を転記する(備考:重複し、保守が二重になる)
  * [ ] 選択肢C: 列を固定しない(備考:機械検査できない)

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
