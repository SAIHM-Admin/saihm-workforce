# Hosted and cloud agents

A hosted agent session (Claude Code on the web, a CI job, a cloud task) usually starts on a fresh machine that is discarded at its end, a key created there too. So the identity comes in through the environment's own settings, which the user changes.

- The user runs `export-identity` where the identity lives, with the AI client's own `SAIHM_` settings (or another identity comes out), sets the two values it writes in the environment's settings, never in the chat, deletes the file and starts a new session: the environment reads its variables when a session starts. In Codex, the user also adds `env_vars = ["SAIHM_IDENTITY", "SAIHM_IDENTITY_PASSPHRASE"]` to the `[mcp_servers.saihm]` table (the two names only, when it has an `env_vars` line already: a second one stops Codex): Codex passes a server only a few basic variables.
- The SAIHM server runs inside the session: network access must allow saihm.net, and npm for `npx`.
- Claude Code on the web: the values go under the environment's environment variables, which anyone who uses that environment can read, so it should be one for this user alone, with repositories they trust. The repository's `.mcp.json` passes the values through to the server.
- CI jobs: the two values as the job's secrets; its prompt has to say that readers of its log may see what the memory brings. With a key file of its own (`SAIHM_MASTER_SECRET_FILE`) the job reads only what is shared with it. On a runner SAIHM does not recognize, also set `SAIHM_EPHEMERAL_HOME=1`, so SAIHM keeps no copy of the memories and no sign-in there. In a Codex job, name every SAIHM variable you set, and `CI`, in `env_vars` too.

Take the exact steps from the "Hosted agent environments" section of the README for the installed version (`https://unpkg.com/@saihm/mcp-server-pro@<version>/README.md`; `npm view` shows only the newest version's), not from memory: settings change between versions.
