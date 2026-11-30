# Evidence: task 2.2

- Task: 2.2 [verify] Verify that the PR workflow contains the required pre-review steps and that the repository passes `roadmap --check --base origin/master`.
- Commit: 77fabe5
- Files:
  - `.github/workflows/pr-check.yml`
  - `src/roadmap.js`
  - `src/cli.js`
- Command: `./check.sh`
- Result: PASS (see `result.txt`)
- Viewpoints:
  - The workflow fetches the base branch, runs `roadmap --check --target . --base`, regenerates the roadmap, fails on `git diff --exit-code`, and runs `npm test` and `npm run verify:examples`.
  - The workflow installs Playwright Chromium before the tests so the headless browser tests can run on CI.
  - The repository passes `roadmap --check --base origin/master` on the current branch.
