# Where Claude Code and Codex list and switch skills, plugins and servers

Seen in December 2026, with Codex 0.177.0. When a command or a key is missing, look in the client's own help. For another AI client use the lists and switches that its documentation names, and say so when it has none.

A skill that never starts may have lost its description: with many skills installed, both clients shorten or drop descriptions. In Claude Code (2.1.355), `"skillListingBudgetFraction": 0.02` in `~/.claude/settings.json` doubles the room for them from the next session on; a model with a context window of 200,000 tokens needs `0.1` for as much room. Codex 0.177.0 shows none at all unless `omit_skill_descriptions = false` stands under `[features]` in `~/.codex/config.toml`.

## Claude Code

- **Lists:** `/skills` (sorts by token count), `/skill-doctor` (what each skill costs and how often it is used; in recent versions), `/plugin`, `/mcp`, and `/context` for what the lists take.
- **Folders:** `~/.claude/skills` (personal), `.claude/skills` (this project). A plugin brings its own. Skills in `~/.claude/skills/synced` come from the claude.ai account and are switched there; `/mcp` shows that account's connectors as `claude.ai <name>`.
- **A skill:** the `/skills` menu. Besides on and off it has manual only (`user-invocable-only`) and name only, for a rarely used skill that is clear from its name.
- **A plugin with its skills:** `/plugin`. **A server:** `/mcp disable <server>`.
- **To undo:** the same menu; for a server `/mcp enable <server>`.

## Codex

- **Lists:** `/skills`, `/plugins`, `/mcp`.
- **Folders:** `.agents/skills` in the repository, `~/.agents/skills` and `~/.codex/skills` (personal), a folder that an administrator set, and the skills that come with Codex.
- **A few skills:** `/skills`, then Enable/Disable Skills. Space switches a skill, Esc closes. It is saved at once in `~/.codex/config.toml`, for that copy: a personal skill goes off in every project.
- **Many skills:** one entry for each, all in one block, which the user adds at the end of `~/.codex/config.toml`. At the end, because a setting that stands below an entry becomes part of it and no longer applies, such as the one that makes Codex ask before it acts. `name` switches off every copy of the skill, `path` only the copy with that SKILL.md; an entry has one of the two.

  ```toml
  [[skills.config]]
  name = "skill-name"
  enabled = false

  [[skills.config]]
  path = "/full/path/to/.agents/skills/skill-name/SKILL.md"
  enabled = false
  ```

- **In one project only:** Codex 0.177.0 ignores these entries in the project's own `.codex/config.toml`. A skill that is kept in the project gets its entry with `path` in the file above. For the others, the entries go into a profile, `~/.codex/<name>.config.toml` (letters, digits, - and _), and the user starts Codex there with `codex -p <name>`.
- **A server:** the line `enabled = false` in its `[mcp_servers.<name>]` table, usually in `~/.codex/config.toml`. Never a second table of that name: Codex would not start.
- **A plugin:** `/plugins`, then Space.
- **Afterwards** the user restarts Codex and checks with `/skills` or `/mcp`. To undo, remove the entries or the line.
