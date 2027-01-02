<!-- ai-ddd-translation: source=../../proposal.md sha256=e780afeaaf6b146810a3ff72dde2836e602031282f1d89383aa0604a805d5eff locale=ja -->

# 提案

Issue: ISS-0020-FEATURE

## 背景

現在の `ai-ddd evidence --check` は README ラベルとファイル存在しか検査せず、陳腐化したコミット・変更後の対象ファイル・`evidence/index.md` 欠落・再現不能な `check.sh` を検出できない。鮮度検査・インデックス生成・オプトイン再現性検査を追加しつつ、既存アーカイブ変更は猶予（grandfather）する。

## 変更内容

- `src/evidence.js` を拡張する。
  - 単一行および箇条書きの `Files:` / `Allow-Modified:` を解析し `Commit:` SHA を抽出する `parseEvidenceReadme`。
  - 証跡ディレクトリ・アーカイブ・翻訳/`i18n/`・`docs/roadmap*.md`・`tasks.md`・`docs/loops/**`・`docs/issues/*.md` を除外する `isExcludedFromStaleness`。
  - Git 祖先検査および対象ファイル鮮度検査（Git 外ではクリーンにスキップ）。
  - アクティブ変更での `evidence/index.md`（`Task | Commit | Files | Evidence path | Result`）必須化と `generateEvidenceIndex`（アーカイブ変更は猶予）。
  - `check.sh` を再実行して `result.txt` の `EXIT_CODE=<n>` と照合するオプトイン `reproduce: true`（不足任意ツールチェーンは理由付きでスキップ）。
- `src/cli.js` の `ai-ddd evidence` に `--index` および `--reproduce` を接続する。
- `tests/evidence.test.mjs` を更新・拡張し、先行する全9変更の `evidence/index.md`（および後続 EPIC 変更で共有更新された最小限の `Allow-Modified:`）を生成して本変更の証跡と `index.md` を記録する。

## 機能

### 変更機能

- `change-evidence`: 除外・`Allow-Modified:` 付き Git 鮮度検査、アクティブ変更での `evidence/index.md` 必須化、オプトイン `--reproduce`。
- `cli-installer`: `ai-ddd evidence` への `--index`・`--reproduce` フラグ追加。

## 影響範囲

- 変更モジュール: `src/evidence.js`、`src/cli.js`、`tests/evidence.test.mjs`。
- 生成／更新成果物: `epic/loop-engineering` 上の全10アクティブ変更の `evidence/index.md` および共有ファイルの最小限の `Allow-Modified:`。
