---
id: ISS-0013-CHORE
status: proposed
category: LOC
agreed: 2026-12-19
change: base-and-supported-locales
source: https://github.com/FukayaLearning/AI-DDD/issues/13
title: Support required base language and optional supported languages in ai-ddd init and localization
title_ja: ai-ddd init と localization で基調言語（必須）・サポート言語（任意・複数）を指定できるようにする
---

# ISS-0013-CHORE: ai-ddd init と localization で基調言語（必須）・サポート言語（任意・複数）を指定できるようにする

## 要求

`ai-ddd init` で作成するプロジェクトについて、基調言語（必須・英語表記 `base`）とサポート言語（オプション・複数指定可・英語表記 `supported`）を指定し、基調言語の文書（`<name>.md`）を基点として、サポート言語を `~.<lang>.md`（変更内は `i18n/<lang>/...`）の派生文書および Web UI カタログとして生成・検証できるようにしたい。あわせて既存の分かりにくい `master` / マスター表記を `base` / 基調表記へ見直す。

## 課題

- 現行の `openspec/specs/localization/spec.md` と `src/config.js` は基調言語を `en` に固定し、設定キー・仕様文言でも紛らわしい `locale.master` / 「マスター」表記を使っている。また派生言語も単一の `--locale <bcp47>` のみしか扱えない。
- `ai-ddd init` の対話プロンプト（`src/cli.js`）では言語設定をヒアリングしておらず、非対話フラグでも複数サポート言語を指定できない。
- `src/i18n.js`（`verifyTranslations` / `verifyUiCatalogs`）・`src/installer.js`・`src/skeletons/*`（共通文書および TypeScript/Python/Go/Rust スケルトン）・`schemas/ddd-driven/`・`skills/ddd-workflow/SKILL.md` が「`en` 固定 + 最大 1 つの派生言語」かつ `master` 表記前提になっている。

## 期待する姿

- `ai-ddd init`（対話・非対話の双方）で、基調言語（必須）とサポート言語（オプション・0 個以上）を指定してプロジェクト設定（`ai-ddd.config.json` の `locale: { base, supported }`）、`openspec/config.yaml`、`AGENTS.md`、初期ドキュメント群、4 言語スケルトンを生成できる。
- `ai-ddd verify` と `ai-ddd i18n stamp` が、基調言語の文書を基点として全サポート言語の派生文書（欠落・陳腐化・孤立）および Web UI メッセージカタログのキー整合を検証できる。
- `openspec/specs/localization/spec.md`、`openspec/specs/cli-installer/spec.md`、`schemas/ddd-driven/`、`skills/ddd-workflow/SKILL.md`、4 言語サンプル（`examples/*`）、およびテストが新仕様と `base` / 基調表記に同期している。

## パラメーター

* [x] 1. 基調言語（必須）に許容する言語範囲と既定値: 任意 BCP 47 を許容、対話必須（既定 `en`）・`--yes` 省略時 `en`（選択肢A）
  * [x] 選択肢A: 任意の有効な BCP 47 言語タグを許容する。対話モードでは基調言語を必須項目として質問し（既定値 `en`）、非対話（`--yes`）省略時は `en` とする。`en` 以外（例: `ja`）を基調言語に選んだ場合、`.md` の基調文書はその言語となり、サポート言語（例: `en`）が `.en.md` 派生になる(推奨:「基調言語（必須）」の要求に素直に合致し、英語以外のチームにも英語中心チームにも自然に適用できるため)
  * [ ] 選択肢B: 任意の有効な BCP 47 言語タグを許容するが、`--yes` 非対話モードでも基調言語フラグの明示指定を必須にする（未指定時はエラー）(備考:既存の `--yes` 自動化・テスト・CI 呼び出しが破壊的変更になる)
  * [ ] 選択肢C: 基調言語は常に `en` 固定とし、サポート言語のみ 0 個以上指定可能にする(備考:基調言語を選ぶ自由度がなくなる)
* [x] 2. CLI フラグ名と既存 `--locale` の後方互換: `--base-locale` / `--supported-locales` 新設 + `--locale` 互換維持（併用エラー）（選択肢A）
  * [x] 選択肢A: `--base-locale <bcp47>`（基調言語）と `--supported-locales <csv>`（サポート言語、任意・カンマ区切り、例: `ja,zh`）を新設し、既存の `--locale <bcp47>` は後方互換エイリアス（`base=en`, `supported=[<bcp47>]`、`en` 指定時は `supported=[]`）として維持する。併用時はエラーにする(推奨:「基調言語（base）・サポート言語（supported）」の用語と一致し、既存利用者とテストを壊さず移行でき、既存のプログラミング言語用 `--lang` とも名前衝突しないため)
  * [ ] 選択肢B: `--locale` を廃止し、`--base-locale` / `--supported-locales` のみにする(備考:既存の CLI 呼び出しに対する破壊的変更となる)
  * [ ] 選択肢C: `--base-lang` / `--supported-langs` というフラグ名にする(備考:既存のプログラミング言語指定 `--lang typescript|python|go|rust` と名称が近く紛らわしい)
* [x] 3. `ai-ddd.config.json` の新形式 `locale: { base, supported }` と旧形式 `{ master, user }` の互換方針: `loadProjectConfig` で旧形式も自動変換して互換維持（選択肢A）
  * [x] 選択肢A: `loadProjectConfig` で旧形式 `{ master, user }` も自動変換して読み込む（`master` → `base`、`user !== master` なら `supported: [user]`、一致すれば `[]`）(推奨:既存の生成プロジェクトやサンプルを壊さずに移行できるため)
  * [ ] 選択肢B: 新形式 `{ base, supported }` のみを受け付け、旧形式はエラーにして移行を促す(備考:既存生成プロジェクトに対する破壊的変更となる)
* [x] 4. サポート言語が複数指定された場合の Web UI メッセージカタログとデフォルト表示言語: 基調言語＋全サポート言語のカタログを生成・検査し、既定表示は常に基調言語とする（選択肢B）
  * [ ] 選択肢A: 基調言語カタログを常に必須とし、サポート言語ごとに `<lang>.<ext>` カタログを生成・キー整合検査する（`APP_LOCALE` で任意言語に切替可能。既定表示はサポート言語が指定されていれば先頭サポート言語、未指定時は基調言語とし、既知の `en`/`ja` は実文言・その他 BCP 47 はプレースホルダ雛形を生成する）(推奨:既存の `examples/*`（英語基調 + 日本語表示）との互換を保ちつつ、複数サポート言語にも一貫対応できるため)
  * [x] 選択肢B: 基調言語＋全サポート言語のカタログを生成するが、`APP_LOCALE` 未指定時の既定表示は常に基調言語にする(備考:既存の `examples/*`（英語基調で `ja` を既定表示）の振る舞いが変わる)
  * [ ] 選択肢C: 複数サポート言語はドキュメント（`*.<lang>.md` / `i18n/<lang>/`）のみ対応し、Web UI カタログは基調言語＋先頭 1 言語までとする(備考:ドキュメントと UI でサポート言語の扱いに差が生じる)

## 出典

- Issue: https://github.com/FukayaLearning/AI-DDD/issues/13
- 合意日: 2026-12-19（旧 `ISS-0013-CHORE` の per-issue 英語基調化は `ISS-0011-CHORE` に統合し、ID 凍結ルールに従い `ISS-0013-CHORE` のまま本要求へ内容を改訂）
