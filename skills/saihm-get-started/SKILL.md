---
name: saihm-get-started
description: "Sets SAIHM up in an AI client, or finds out why it does not work or does not remember. Use when the user wants to try or install SAIHM, says that it forgets or fails, asks or wants to choose how much the agent may do by itself, or when memory tools are missing. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Get started with SAIHM

The key stays with the user: never ask for it, and use none that is pasted into the chat.

**List the folder you work in first:** what the user names, such as a note, a list or a result, is usually there. Look before you ask for it or say that it is missing.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools), the first call is `saihm_status`.

1. **Look what is there.** The tool can have a longer name that ends in `saihm_status`.
   - It shows a plan and an agent ID: SAIHM works. Go to step 4, or to step 2 for one more AI client.
   - It answers that there is no SAIHM memory yet on this device: go to step 3.
   - There is no such tool: ask the user to look for SAIHM in the AI client's list (Claude Code: `claude mcp list` and `claude plugin list`; Codex: `codex mcp list`). When it is listed, or was added here before, it does not start: go through "When SAIHM does not connect" in [references/setup-details.md](references/setup-details.md). Otherwise go to step 2.
2. **Add the server.** `node --version` must show 24.13.1 or later; if not, offer to install Node.js, or to update it the way it was installed. Show the command or the block for this AI client (setup-details), run a command on the user's yes, and leave a settings file to the user, because it can hold keys. Then the user restarts the AI client and asks you again.
3. **The key.** Ask: "Have you used SAIHM before, in another AI client or on another computer?" A join makes a new, empty memory, so only a no leads to one, or a key that is lost with every copy.
   - **No:** ask whether the user has a GitHub account: a join needs one. With it, when the user wants to join, call `saihm_join`. It asks the same, maybe also whether this home folder is kept and theirs alone: ask them. Then it gives a link and a code for the browser. Its answer names the key file: ask the user to keep a copy of that file outside this computer, because without it nobody can open the memories, SAIHM included. Without a GitHub account, the user starts at saihm.net/free with a Microsoft or Google account: the page gives them the key file and says where it goes. After a restart, do step 4.
   - **Yes, on this computer:** both AI clients use the same key by themselves, unless one runs in WSL or a container (then as on another computer), or the other one has settings whose names start with `SAIHM_`. Then the user copies all of these into the new entry before its first start, not through the chat (the Claude Code plugin has no entry: see setup-details).
   - **Yes, on another computer:** see "The same key on another computer" in setup-details.
   - **For a company's Enterprise plan:** the user runs `npx -y @saihm/mcp-server-pro@latest identity-record --create` and gives the agent ID it prints to the plan's owner.
4. **Check.** Say the plan and the agent ID that `saihm_status` shows. After a join, ask whether the key file has a copy outside this computer. Unless they just joined, ask the user to compare this ID with the one in their other AI apps and computers: it must be the same, or another one for a memory kept apart on purpose. If not, save nothing and do not join: for one kept apart, do step 2 of saihm-keep-clients-apart, else step 3 again. For a check only, stop here; when only one memory is missing, go on with saihm-find-past-work.
5. **A first memory,** after a join or when the user asks for one. Say: "Saving and reading SAIHM memories counts toward your SAIHM plan's usage; saihm.net/pricing shows what each plan includes." Then ask for one thing their agents should know about them or their work. Show it, save it on the yes with the first line `ABOUT <project or subject>: <topic>`, and read it back by its cell id.
6. **By itself, or ask first.** Ask once, word for word:

   > How much may I do by myself?
   > 1. Start a skill that fits, and save what matters. I say so each time. (Recommended)
   > 2. Start skills, but ask before each save.
   > 3. Ask before both.
   >
   > I always ask before I share, erase, install, publish or change settings.

   Keep to the answer at once. For later sessions, set three things, each on the user's yes, as "By itself, or ask first" in setup-details says:
   - in `join-settings.json` beside the key file, `SAIHM_AUTO_SAVE`: `1` for 1, `ask` for 2 and 3
   - in the user's own instruction file, this line (in place of an older one about the saihm- skills): `Before you start a task or answer a question, and before every push, share or erase, check whether one of the saihm- skills fits. If one does, load it first and follow it; if none does, go on without one.` (for 3: `ask me before you use it` in place of `load it first and follow it`)
   - in their profile, the answer (saihm-configure)

   Say which of them are set.
7. **Next.** Offer saihm-configure for lasting preferences (where it is missing: conventions 17), saihm-collect-tool-memories for what other tools remember, and saihm-connect-my-agents for their other agents. When the user works with git, offer the push check of saihm-keep-secrets-out (its step 7). To a user with Markdown notes, mention SHM once: it finds notes by meaning ("SHM" in setup-details).

When the user does not want SAIHM, stop: nothing is installed or joined.
