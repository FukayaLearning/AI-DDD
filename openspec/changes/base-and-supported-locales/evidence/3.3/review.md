# Review: Task 3.3

Audited schemas/ddd-driven, skills/ddd-workflow/SKILL.md, src/ and README.md for stale master/user localization wording.

- schemas/ddd-driven and the skill use locale.base / locale.supported only.
- Remaining "master" hits are intentional: the legacy { master, user } config converter and resolveMasterForTranslation alias (src/config.js, src/i18n.js), glossary.js internals and glossary prose (ISS-0011-CHORE scope), and origin/master git commands.
