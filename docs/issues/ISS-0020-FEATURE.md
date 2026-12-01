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

## 決定事項（推奨）
- `Commit:` の祖先検査と index.md の網羅性は既定で実行する。
- `--reproduce` は opt-in とし、ツールチェーン不足時はスキップ理由を明示する。
- index.md の列は Task / Commit / Files / Evidence path / Result とする。

## 未決
- [ ] `Commit:` 以降の変更をどこまで許容するか（証跡ファイル自身は除く、翻訳は除く等）
- [ ] `--reproduce` の実行環境依存（Docker / Go / Python / Rust）をどう扱うか
- [ ] archive 済み変更の index.md を遡及適用するか

## 出典
- 起票元: 2026-12-02 のレビュー負荷レビュー
- 合意日: 2026-12-02
