# Tasks

## Implementation

- [ ] 1.1 Extend `src/reviews.js` with `generateReviewGuide` writing `docs/reviews/<change>/guide.md` for active and archived changes without broken links or GitHub auto-post
- [ ] 1.2 Wire `ai-ddd review --write --change <name>`, `ai-ddd review guide --change <name>`, and `review --help` in `src/cli.js`
- [ ] 1.3 Update `.github/pull_request_template.md` in place with `Issue`, `Change`, `Base Branch`, `Mode`, `Review-Unit`, guide/evidence references, reading order, and human-focused checklist

## Verification

- [ ] 2.1 Extend `tests/reviews.test.mjs` covering `generateReviewGuide` (active & archived), CI vs human checklist split, safe links, CLI `--write`/`guide`/`--help`, and `.github/pull_request_template.md`
- [ ] 2.2 [verify] Capture verification evidence under `evidence/2.2/` (`check.sh`, `result.txt`, `README.md`)
