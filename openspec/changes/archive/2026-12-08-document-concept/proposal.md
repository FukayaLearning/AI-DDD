# Proposal

Issue: ISS-0006-CHORE

## Why

AI-DDD の設計思想（なぜ 5 段階か、なぜ C1 100% か、なぜ人間レビューを archive 後に集約するのか）が `README.md` の機能記述と `skills/ddd-workflow/SKILL.md` の制約リストに分散し、意図が追えない。ソフトウェア工学者が手法の妥当性を判断できる Why の文書を 1 か所にまとめる。

## What Changes

- `docs/concept.md`（英語マスター）と `docs/concept.ja.md`（日本語版）を新設する。
- 主目的、層の整理、課題ID とロードマップ、人間レビューの位置、差し戻しの原則、プロトタイプ駆動の 6 節をまとめる。
- README=How、concept=Why とし、`README.md` から concept へリンクする（パラメーター1 選択肢A）。
- 読者像は評価者（ソフトウェア工学者）を主対象にする（パラメーター2 選択肢A）。
- `examples/*` は実証として 1 節に留め、詳細は各 example の README へ委譲する（パラメーター3 選択肢A）。
- 日本語版には `ai-ddd-translation` ヘッダを付与する。
- `ISS-0006-CHORE` を `proposed` / `change: document-concept` に更新し、`docs/roadmap.md` / `docs/roadmap.ja.md` を再生成する。

## Capabilities

### New Capabilities

なし。文書のみの変更であり、システムの観測可能な振る舞いは変わらない。`.openspec.yaml` に `skip_specs: true` を設定する。

### Modified Capabilities

なし。

## Impact

- **Docs**: `docs/concept.md` / `docs/concept.ja.md`（新規）、`README.md`（concept へのリンク）、`docs/issues/ISS-0006-CHORE.md`、`docs/roadmap.md` / `docs/roadmap.ja.md`（生成物）。
- **Out of scope**: `examples/*` の実装詳細、README の機能一覧の再構成、意味の妥当性の機械検査。
