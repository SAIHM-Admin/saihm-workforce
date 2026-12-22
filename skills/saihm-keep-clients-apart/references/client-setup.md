# One identity for each client

Show these changes; the user makes them.

1. **A project folder** for each client, never one for two. Its instruction file gets the line with the identity.
2. **A SAIHM entry** in the AI client's settings, named after the client, such as `saihm-acme`. Take the block for this AI client from SAIHM's README (github.com/SAIHM-Admin/saihm-mcp-server-pro), started with `npx -y @saihm/mcp-server-pro@latest`, and add a `SAIHM_HOME` of its own as a full path, since SAIHM refuses `~` and relative paths there. SAIHM keeps an encrypted copy of the client's memories in that folder; with `SAIHM_RECALL_CACHE` at `0` in the entry it makes none.
3. **An identity.** The new folder holds none yet. The free plan is one per person, so a free join works for one client. For each further client, a plan bought at saihm.net/join starts a new identity, or the client's own one comes in with `export-identity`. If a join says that the free plan was already used, stop: never bring one client's identity into another client's entry.
4. **Nothing that overrides it.** `SAIHM_IDENTITY`, `SAIHM_MASTER_SECRET_FILE` or `SAIHM_MASTER_SECRET_HEX`, set in the shell or for every entry, wins over `SAIHM_HOME`. The user looks for these names, shows no value, and leaves one in a single client's entry at most.
5. **One entry on at a time.** With two, one slip calls the other client's tools.
6. **SHM,** if the user has it: a home, a notes folder and a project folder for each client. Setup in a folder that another client's SHM already uses keeps both, and both then get every prompt: if setup names another socket, stop and take the other one out first. In the terminal for one client's SHM commands, `XDG_DATA_HOME` is a folder of that client's own and `SAIHM_HOME` the one of its entry, both full paths; set them there only, because other programs read `XDG_DATA_HOME` too. The entry runs the SAIHM version that `shm setup` names. Name no note after a client: SHM shows the file's name.
7. **Check.** Restart the AI client. `saihm_status` shows an agent ID that no other client has.
