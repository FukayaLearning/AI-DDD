---
id: ISS-0030-CHORE
status: proposed
category: DOC
agreed: 2026-12-18
change: add-repository-license
source: https://github.com/FukayaLearning/AI-DDD/issues/30
title: Add license information to the repository
title_ja: リポジトリにライセンス情報を追加する
---

# ISS-0030-CHORE: リポジトリにライセンス情報を追加する

## 要求

AI-DDD リポジトリにライセンス情報を明記し、利用者が再利用・改変・再配布の条件を明確に判断できるようにしたい。

## 課題

- リポジトリは GitHub 上で公開（`PUBLIC`）されているが、ルートに `LICENSE` ファイルが存在しない（GitHub の `licenseInfo` も未設定）。
- ルートの `package.json` に `license` フィールドがない。
- `README.md` にライセンスに関する記載がない。
- `examples/*` の各マニフェスト（`package.json` / `pyproject.toml` / `Cargo.toml`）にもライセンス情報がなく、利用条件が不明確である。

## 期待する姿

- リポジトリルートに `LICENSE` ファイルを配置し、GitHub 上でライセンスが自動認識される。
- ルートの `package.json` に適切な SPDX 識別子の `license` フィールドを追加する。
- `README.md` に License セクションを追加し、採用ライセンスと `LICENSE` ファイルへの参照を明記する。

## パラメーター

* [x] 1. 採用するライセンス種別: MIT License（選択肢A）
  * [x] 選択肢A: MIT License(推奨:OSS ツール・テンプレートとして導入障壁が最も低く、企業・個人ともに利用しやすいため)
  * [ ] 選択肢B: Apache License 2.0(備考:特許条項の明示や NOTICE 管理が必要になり、MIT より手続きがやや増える)
  * [ ] 選択肢C: その他のライセンス（BSD-3-Clause / MPL-2.0 / GPL 等）(備考:コピーレフト系の場合は生成物や参考実装の再利用条件に制約が生じる)
* [x] 2. `LICENSE` ファイルに記載する著作権表記（Copyright holder / Year）: `Copyright (c) 2026 Takashi Fukaya`（選択肢A）
  * [x] 選択肢A: GitHub オーナー名義（例: `2026 FukayaLearning` または `2026 Takashi Fukaya`）を記載する(推奨:リポジトリの所有実態と一致し、帰属先が明確になるため)
  * [ ] 選択肢B: プロジェクト名義（例: `2026 AI-DDD Contributors`）を記載する(備考:法的帰属先が曖昧になる場合がある)
* [x] 3. リポジトリ内でライセンス情報を記載する範囲: ルートの `LICENSE`・`package.json`・`README.md` の License セクションに限定する（選択肢A）
  * [x] 選択肢A: ルートの `LICENSE`、`package.json` の `license` フィールド、`README.md` の License セクションを追加する(推奨:GitHub の自動認識、npm パッケージ規約、閲覧者への明示を最小変更で網羅できるため)
  * [ ] 選択肢B: 選択肢A に加え、`examples/*` のマニフェスト（`package.json` / `pyproject.toml` / `Cargo.toml`）にもライセンスを明記する(備考:4 言語の参考実装にも一貫して明示できるが、変更対象が増える)
  * [ ] 選択肢C: ルートの `LICENSE` ファイルのみ追加する(備考:`package.json` や `README.md` からライセンス種別が読み取りにくい)
* [x] 4. `ai-ddd init` で生成するプロジェクトへのライセンス生成を含めるか: 本課題は AI-DDD リポジトリ自体の整備に限定し、`ai-ddd init` 対応は不要（別課題の起票もしない）（選択肢A）
  * [x] 選択肢A: 本課題は AI-DDD リポジトリ自体のライセンス整備に限定し、`ai-ddd init` の対応は別課題（`FEATURE`）に分離する(推奨:「1 課題 = 1 要求 = 1 変更」の原則を守り、CLI 仕様変更とドキュメント整備を分離できるため)
  * [ ] 選択肢B: 本課題内で `ai-ddd init` のライセンス生成（`--license` オプション等）も同時に実装する(備考:CLI 仕様・テスト・4 言語スケルトンの変更が混ざり、レビュー負荷が大きくなる)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/30
- 合意日: 2026-12-18
