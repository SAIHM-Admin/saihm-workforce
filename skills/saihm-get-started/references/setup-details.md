# Setup details

## The entry, by AI client

First let the user run `npx -y @saihm/mcp-server-pro@latest --version` once: it downloads SAIHM, so that the first start is quick. Keep `@latest` in the entry: without it, an older copy on the computer can start.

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

- **On a computer of their own:** they copy the key file to the same place there: `~/.saihm/free-identity.key`, or the folder that `SAIHM_HOME` names. On a USB stick or in a password manager, not by mail, chat or a synced folder. A key file that is there already opens another memory: they rename it first, and never overwrite it.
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
