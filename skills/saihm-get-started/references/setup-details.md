# Setup details

## The entry, by AI client

First let the user run `npx -y @saihm/mcp-server-pro@latest --version` once: it downloads SAIHM, so that the first start is quick. Keep `@latest` in the entry: without it, an older copy on the computer can start.

**One more AI client on a computer that has the key:** the user runs `npx -y @saihm/mcp-server-pro@latest add-client <name>` (claude, claude-desktop, cursor, gemini, antigravity, copilot, cline or vscode; for Codex the line below), in a terminal with the same `SAIHM_` settings as the AI client that works, if that has any. It writes the entry, keeps what is there, and says what is left to do. Without a key it writes nothing: then the entry goes in by hand, as below.

- **Claude Code:** `claude mcp add --scope user saihm -- npx -y @saihm/mcp-server-pro@latest` adds it for every project. SAIHM can also come as a plugin (`claude plugin list`): keep one of the two, never both.
- **Codex:** `codex mcp add saihm -- npx -y @saihm/mcp-server-pro@latest`.
- **Claude Desktop, Cursor, Gemini CLI and others:** the user adds this entry to the settings file. Where the list mcpServers is there already, only the part `"saihm": { ... }` goes into it, beside the others:

  ```json
  {
    "mcpServers": {
      "saihm": { "command": "npx", "args": ["-y", "@saihm/mcp-server-pro@latest"] }
    }
  }
  ```

  Claude Desktop: Settings > Developer > Edit Config. Cursor: `~/.cursor/mcp.json`. Gemini CLI: `~/.gemini/settings.json`.
- **VS Code:** the same entry with `"type": "stdio"`, in the user's `mcp.json` (command "MCP: Open User Configuration"), under servers instead of mcpServers.
- **A hosted session or a build job,** whose home folder is thrown away: never join there. The user puts the two values of the next section into the environment's secrets, in an environment that only they use, and sets `SAIHM_EPHEMERAL_HOME=1` there. An entry that the commands above make goes with the home folder: read "Hosted agent environments" in github.com/SAIHM-Admin/saihm-mcp-server-pro, and give the user the steps for their host, for the entry and the network access.

## The same key on another computer

The user does this; you never open, print or ask for a key. No join on the new computer.

- **On a computer of their own:** they copy the key file, and `join-settings.json` beside it if there is one, to the same place there: `~/.saihm/free-identity.key`, or the folder that `SAIHM_HOME` names. On a USB stick or in a password manager, not by mail, chat or a synced folder. A key file that is there already opens another memory: they rename it first, and never overwrite it.
- **Anywhere else:** on the computer that has the key, in a terminal with the same `SAIHM_` settings as the AI client there, they run `npx -y @saihm/mcp-server-pro@latest export-identity`. It names a file with two values, `SAIHM_IDENTITY` and `SAIHM_IDENTITY_PASSPHRASE`. They set both in the new environment's own settings or secrets, never in the chat or in a file of a repository, keep a copy in a password manager, and delete the file. Codex passes them on only when its table `[mcp_servers.saihm]` holds `env_vars = ["SAIHM_IDENTITY", "SAIHM_IDENTITY_PASSPHRASE"]` (add the names to the line `env_vars` that is there, if there is one).

Each key opens only its own memories: with several identities, do this for each. Then restart the AI client and go on at the check of the agent ID.

**With the Claude Code plugin** there is no entry to change: the user starts Claude Code from a terminal in which the same `SAIHM_` settings are set. Where that is not possible, they turn the plugin off and add SAIHM as an entry with these settings.

## When SAIHM does not connect

Go through this list with the user, and stop at the first thing that is wrong:

1. The AI client was not restarted after the change.
2. `node --version` shows nothing, or less than 24.13.1.
3. The first start took too long: run the command with `--version` above, then restart. When that is not enough, give it a minute: `startup_timeout_sec = 60` in Codex's table, `MCP_TIMEOUT=60000 claude` for Claude Code.
4. The settings file is not valid: a comma too many, or a blank copied from a web page.
5. The plugin is switched off: `claude plugin enable <its name>`.
6. `SAIHM_ENDPOINT_URL` names something other than `https://saihm.net/mcp`, and not on purpose; or the network does not let the computer reach saihm.net.
7. An old version starts: saihm-configure has the steps for an update.

## SHM

SHM finds the user's Markdown notes by meaning, on their own computer. In Claude Code it can add a matching note to a prompt; in any AI client its tool `shm_recall` searches when asked. It needs a SAIHM account on any plan, the free one included.

1. Tell the user what a setup does: it downloads SHM, which is large, and two models at the first use; it makes a folder for SHM (`~/.local/share/shm`) with a key for its index; it adds hook entries to this project's `.claude/settings.local.json` and keeps a copy of that file as it was; and its service has to keep running, or nothing is found. Ask which folder holds the notes, and end with the question whether to set it up.
2. On a yes that follows, look first: `npx -y @saihm/shm@latest setup --notes <folder> --saihm-version <number> --dry-run`. The number is what `npm view @saihm/mcp-server-pro version` prints, and SAIHM's entry has to name the same one in place of `latest`.
3. When it refuses, or names another folder or other projects, stop and tell the user. Otherwise run it again with `--yes` in place of `--dry-run`.
4. The user starts `npx -y @saihm/shm@latest serve` in a terminal with the same `SAIHM_` settings as the AI client, and leaves it open.
5. For the search tool, `npx -y @saihm/shm@latest setup --mcp --dry-run` prints the command for Claude Code; other AI clients get a server that runs `npx -y @saihm/shm@latest mcp`.

**By itself, or ask first** (step 6 of the skill). Show each change, and make it on the user's yes:

- **Saving:** `saihm_status` shows `auto-save=on` for choice 1, `auto-save=ask` for 2 and 3. SAIHM before 0.18.0 has no such setting: saihm-configure updates it. To change it, `SAIHM_AUTO_SAVE` becomes `1` or `ask`. In `join-settings.json` beside the key file (`~/.saihm`, or the folder that `SAIHM_HOME` names) you change this one value; that file holds no key, and it counts for every app on this computer that does not set the value itself. Where SAIHM's entry sets it, or there is no such file, the user changes the entry, never one in a file that others use too. Then the app restarts. Where other people talk to the agent, or a job runs alone, the value is `0`.
- **Skills:** one line, in the user's own instruction file (Claude Code `~/.claude/CLAUDE.md`, Codex `~/.codex/AGENTS.md`, Gemini CLI `~/.gemini/GEMINI.md`; in Cursor, the user adds a User Rule): `Before you start a task or answer a question, and before every push, share or erase, check whether one of the saihm- skills fits. If one does, load it first and follow it; if none does, go on without one.` For choice 3, `ask me before you use it` stands in place of `load it first and follow it`. Where such a line is there already, change that one. For 2 and 3, a line there that lets an agent save without asking is changed: it asks first.
- **Every app:** saihm-configure keeps the answer as a line in the user's profile.
