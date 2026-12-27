<!-- ai-ddd-translation: source=../../proposal.md sha256=0f22c1331673012967b4212406b4da97ec0840a77be6a673ba784497ae8670bc locale=ja -->

# 提案
Issue: ISS-0024-CHORE

## 理由
ローカル環境に Go などのツールチェーンが不足している場合、`npm test` がその言語の検証を黙ってスキップして成功扱いにし、CI で初めて失敗が露呈する手戻りが発生する。

## 変更内容
- `src/config.js`（`VALID_DISTRIBUTIONS`、`buildProjectConfig`、`loadProjectConfig`）と `src/installer.js`（`initProject`）で `ai-ddd.config.json` の `distribution` を保存・検証し、`src/doctor.js` では `openspec/config.yaml` の `Distribution:` フォールバック付きで解決する。
- `src/doctor.js` を追加し、`findPlaywrightChromium`・`inspectToolchains({ distribution, targetDir, runner, playwrightFinder, env })`・`formatDoctorReport` を実装する。`node`・`go`・`python3`/`python`・`cargo`（Rust）・`docker`（`distribution === "docker"` の場合のみ必須、ISS-0024-CHORE#2 選択肢B）・および `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` / `PLAYWRIGHT_BROWSERS_PATH` / `~/.cache/ms-playwright` 配下の Playwright ヘッドレス Chromium（必須、欠落メッセージは正確に案内）を検査する。
- `src/cli.js` に CLI サブコマンド `ai-ddd doctor [--target <dir>] [--dist <docker|binary|library>] [--require-all] [--json]` を追加し（ISS-0024-CHORE#3 選択肢A）、不正な `--dist` 値を `VALID_DISTS` で拒否する。
- `tests/run-all.mjs` を更新してテスト実行前にツールチェーン検査を行い、既定は警告・`--require-all` 指定時は終了コード 1 で失敗させ（ISS-0024-CHORE#1 選択肢B）、`.github/workflows/pr-check.yml` を `npm test -- --require-all` に更新する。
- `tests/doctor.test.mjs` に単体/CLI テストを追加・拡充し、`tests/run-all.mjs` に組み込む。
- `AGENTS.md`・`AGENTS.ja.md`・`CLAUDE.md`・`CLAUDE.ja.md`・`README.md`・`README.ja.md` に `ai-ddd doctor` および CI と同じツールチェーンによるローカル検証手順（`npm test -- --require-all`）を記載する。

## 影響範囲
- `src/config.js`、`src/installer.js`
- `src/doctor.js`（新規）
- `src/cli.js`
- `.github/workflows/pr-check.yml`
- `tests/run-all.mjs`、`tests/doctor.test.mjs`（新規）
- `AGENTS.md`、`AGENTS.ja.md`、`CLAUDE.md`、`CLAUDE.ja.md`、`README.md`、`README.ja.md`
- `docs/issues/ISS-0024-CHORE.md`、`docs/issues/ISS-0024-CHORE.ja.md`、`docs/roadmap.md`、`docs/roadmap.ja.md`
- 決定済みパラメーター:
  - ISS-0024-CHORE#1: 選択肢B（既定は警告、CI では `--require-all` で失敗させる）
  - ISS-0024-CHORE#2: 選択肢B（distribution が docker の場合のみ必須）
  - ISS-0024-CHORE#3: 選択肢A（CLI サブコマンド `ai-ddd doctor`）
