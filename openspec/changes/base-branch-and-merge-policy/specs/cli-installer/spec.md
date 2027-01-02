# Spec Delta

## ADDED Requirements

### Requirement: Base branch initialization and Git policy configuration
`ai-ddd init` SHALL accept `--base-branch <name>` (and prompt interactively using the detected Git default branch, falling back to `master` outside Git) and persist `git: { baseBranch, mergeMethod, mergeCommitSubjectFormat }` in `ai-ddd.config.json`. `loadProjectConfig` MUST validate `git.baseBranch` and `git.mergeMethod` (`merge`, `squash`, or `rebase`) while providing backward-compatible defaults when `git` is omitted.

#### Scenario: Non-interactive init persists explicit base branch
- **GIVEN** a target directory initialized with `ai-ddd init --base-branch main --yes`
- **WHEN** `ai-ddd.config.json` is loaded
- **THEN** `config.git.baseBranch` is `"main"`, `config.git.mergeMethod` is `"merge"`, and the subject format includes `ISS-<NNNN>-<TYPE>` and `Change: <change>`

#### Scenario: Invalid base branch or merge method is rejected
- **GIVEN** `--base-branch "bad branch"` or `ai-ddd.config.json` with `git.mergeMethod: "fast-forward"`
- **WHEN** `ai-ddd init` or `loadProjectConfig` runs
- **THEN** validation fails with a clear error message

#### Scenario: Existing config without git section keeps safe defaults
- **GIVEN** an existing `ai-ddd.config.json` without a `git` field
- **WHEN** `loadProjectConfig` parses it
- **THEN** `config.git.baseBranch` defaults to `"master"` and `config.git.mergeMethod` defaults to `"merge"`

### Requirement: Config-driven base branch defaults across CLI commands
`ai-ddd pr-scope` and `ai-ddd loop init` SHALL default their base branch to `config.git.baseBranch` when `--base` is omitted (using `origin/<baseBranch>` for `pr-scope` and `<baseBranch>` for `loop init`), falling back to `master` when no config exists. Generated `openspec/config.yaml` and `AGENTS.md` MUST record the configured base branch and merge-commit policy.

#### Scenario: Loop init inherits configured base branch
- **GIVEN** a repository with `ai-ddd.config.json` setting `git.baseBranch: "main"`
- **WHEN** `ai-ddd loop init --run-id demo --mode HOTL --unit epic/demo` runs without `--base`
- **THEN** `state.json` records `baseBranch: "main"`

#### Scenario: Generated AGENTS.md documents merge commit policy
- **GIVEN** a project initialized with `ai-ddd init --base-branch main --yes`
- **WHEN** the generated `AGENTS.md` and `openspec/config.yaml` are inspected
- **THEN** both reference `main` as the base branch, recommend merge commits over squash merges, and include the `ISS-<NNNN>-<TYPE>` and `Change:` subject convention
