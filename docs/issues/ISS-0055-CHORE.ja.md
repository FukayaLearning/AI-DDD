<!-- ai-ddd-translation: source=ISS-0055-CHORE.md sha256=c1ac5786f2fbb240a43039946edd116fd329543dc8aaf55eac9c0baaddc51a8f locale=ja -->

# ISS-0055-CHORE: 用語集の表現対応表（IPA言及）と USDM ラベル定義を精緻化する

## 要求

`docs/glossary.md` および `docs/glossary.ja.md` の表現対応表と `USDM` 定義を精緻化し、根拠資料のない IPA 言及の整理と USDM ラベル種別の明確化を行う。

## 課題

- `docs/glossary.md` / `docs/glossary.ja.md` の表現対応表では、具体的な IPA 資料を示さないまま `General Requirements Engineering (e.g., IPA, Reference)` / `一般的な要求工学（IPA 等）の概念（参考）` と記載しており、IPA がその対応関係を定めているように読まれ得る。
- `USDM` の定義文にある `labels` / `ラベル` が抽象的であり、仕様ラベル・キーワードラベルを指すことが明瞭でない。

## 期待する姿

- `docs/glossary.md` / `docs/glossary.ja.md` の表現対応表の参考列ヘッダについて、決定されたパラメーターに従って IPA 言及の削除または根拠資料リンクの追加を行う。
- `USDM` の定義文で、仕様ラベル・キーワードラベル（`specification labels, and keyword labels` / `仕様ラベル・キーワードラベル`）を明記する。
- `docs/glossary.ja.md` の翻訳 `sha256` が更新され、`ai-ddd glossary --check --target .` が成功する。

## パラメーター

* [ ] 1. 表現対応表の列名における IPA 言及の扱い
  * [ ] 選択肢A: IPA 言及を削除し、「General Requirements Engineering (Reference)」/「一般的な要求工学の概念（参考）」とする(推奨: 外部 IPA 資料の版依存やリンク切れを避けつつ、IPA がこの対応関係を定めているように読まれるのを防げるため)
  * [ ] 選択肢B: IPA 言及を残し、具体的な IPA 資料へのリンクを追加する(備考: 外部資料の URL や版情報の保守が必要になる)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/55
- 関連: #5
- 合意日: 2026-12-29
