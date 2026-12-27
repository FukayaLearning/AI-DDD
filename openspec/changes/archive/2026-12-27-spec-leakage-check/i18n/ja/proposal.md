<!-- ai-ddd-translation: source=../../proposal.md sha256=4abd9f04080fe0938a9da604a75f87cb02806eba1319393f50b8a3e5e683ec7b locale=ja -->

# 提案
Issue: ISS-0021-FEATURE

## 理由
`ddd-schema` 仕様はドメイン仕様への実装漏洩を禁止しているが、`ai-ddd verify` には機械検査がない。レビュー担当が全仕様を目視で読み、エラーコード・アーキテクチャ役割名・技術詳細を探している。

## 変更内容
- `src/leakage.js` を追加し、英語基調の仕様ファイル（`openspec/specs/**/spec.md`、`openspec/changes/*/specs/**/spec.md`）を検査する `checkSpecLeakage(targetDir, config)` を実装する。`archive/`・`i18n/`・`design.md`・`spec.ja.md` 等の翻訳ファイルは除外する（ISS-0021-FEATURE#2 選択肢A）。
- 既定パターン（`ERR_*`/`E_*` エラーコード、`Controller`/`Repository`/`Mapper`/`Gateway`/`DTO`、`SELECT`/`INSERT`/`UPDATE`/`DELETE`/`HTTP`/`HTTPS`/`JSON`/`YAML`/`SQL`/`Playwright`/`React` 等）に加え、`specLeakage.allowlist` / `specLeakage.denylist` 設定に対応する（ISS-0021-FEATURE#1 選択肢B）。
- `src/verifier.js` の `verifyProject` に組み込み、`ddd-driven` プロジェクトで段階適用できるようにする（ISS-0021-FEATURE#3 選択肢B）。
- `tests/leakage.test.mjs` を追加し、`tests/run-all.mjs` に組み込む。

## 影響範囲
- `src/leakage.js`（新規）
- `src/verifier.js`
- `tests/leakage.test.mjs`（新規）、`tests/run-all.mjs`
- `docs/issues/ISS-0021-FEATURE.md`、`docs/issues/ISS-0021-FEATURE.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- 決定済みパラメーター:
  - ISS-0021-FEATURE#1: 選択肢B（固定パターン＋設定の allowlist/denylist）
  - ISS-0021-FEATURE#2: 選択肢A（英語基調のみを対象にする）
  - ISS-0021-FEATURE#3: 選択肢B（変更時に段階適用する）
