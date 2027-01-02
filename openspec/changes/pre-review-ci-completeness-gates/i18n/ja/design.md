<!-- ai-ddd-translation: source=../../design.md sha256=f3b1d82433835292a2c285c0b3cc854229b1bd5dba89231376a50911dee40784 locale=ja -->

# Design

[proposal.md](./proposal.md) と `ISS-0019-FEATURE` を参照。`src/docs-links.js` は行番号を保持しつつコードブロックとインラインコードを除外して相対リンクとアンカーを検査する。`src/verifier.js` に `checkAgentsClaudeSync` と `--profile <ddd|docs>`、`src/evidence.js` に 0 件スキップログ、`src/tracer.js` にマトリクス鮮度検査を追加し、`.github/workflows/pr-check.yml` を更新する。
