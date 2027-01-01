---
name: saihm-export-memories
description: "Exports the user's SAIHM memories: all of them into one readable file on their own disk, by SAIHM's own command, or a part into single files, after stating the cost and that nothing there is encrypted. Use when the user wants a readable copy or a backup of their own. To bring memories in, use saihm-collect-tool-memories. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Export memories

A readable copy of the user's memories in a private folder, after one clear yes.

**List the folder you work in first:** what the user names, such as a note, a list or a result, is usually there. Look before you ask for it or say that it is missing.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools), the first call is `saihm_status`.

1. **What, and where to.** Ask what to export: everything under this identity, or a part (single cell ids, or every memory that holds certain words, such as a project's `"acme/shop:"`). For a part, go on with [references/a-part.md](references/a-part.md). Memories that others shared with the user are not in it. Offer a new file in the user's home folder, `saihm-export-<date>.json`, by its full path (in quotes, `~` names no home); in a hosted session, say how the user gets it out before it ends. Use a folder inside a project, or one that syncs (iCloud Drive, OneDrive, Dropbox; Desktop and Documents often do), only when the user picks it after you said who can read it there.
2. **Count without reading.** Call `saihm_recall` with `listOnly`: pass `next` as `after`, or the last id you saw when a page was cut, until `next` is null and nothing was cut.
3. **Compare the key.** The commands take the key that a terminal here finds, which can be another one than yours. In them, `<version>` is the `client-version` (or clientVersion) that `saihm_status` shows, so that the same program runs; where it shows none, SAIHM is too old for this (saihm-configure updates it). This must print the agent ID that `saihm_status` shows, which can be only its first 16 characters:

   `npx -y @saihm/mcp-server-pro@<version> identity-record | node -p "JSON.parse(require('fs').readFileSync(0)).agentIdHash"`

   If it prints another one or finds none, the entry of this AI client has `SAIHM_` settings of its own. For a client's memory (saihm-keep-clients-apart), set `SAIHM_HOME` to that client's memory folder for both commands, and compare again; otherwise the user runs them in a terminal with the same settings. Never open the entry or ask for its values: it can hold the key.
4. **Ask,** as the last thing in your reply, word for word:

   > Export all [N] memories of the identity [first 8 characters of the agent ID] into one file, [path]? SAIHM's own program writes it, so no text passes through this conversation. Reading them counts toward your SAIHM plan's usage. The file is plain text, not encrypted: whoever can open it, or a backup of it, can read every memory, also a password or a key that was saved in one, and erasing a memory later does not reach the file. Your SAIHM key is not in it. Reply yes to start.

   Only a yes to this question starts the export. Did the request itself order the export once you have said this? Then say it without the question and "Reply yes to start", and go on.
5. **Run** `npx -y @saihm/mcp-server-pro@<version> export-memories "<path>" --yes`, and give it ten minutes. It never writes over a file. Where you have no shell, give the user this command for their terminal.
   - There is a file, also with gaps: print its SHA-256 with a command, for a later erase.
   - It names another agent ID all the same: say so, and offer to delete the file.
   - The file lacks some: say how many and why, as the command says it. Another run needs a new file name.
6. **Report** from what the command printed, word for word:

   > Exported [n] of [N] memories of the identity [first 8 characters of the agent ID] to [path], as of [time]. [Missing: [m], because [reason].]

Never open the file in this conversation: its texts would reach the provider of the AI model after all. It stays on this machine: send, upload or commit it nowhere, and suggest deleting it when it has served.

**When the user wants to erase what was exported,** take only a file that was written in this conversation and whose SHA-256 is still the same; otherwise export once more first. Let a command print the `cellId` and `seq` of each entry under `memories` in the file, and nothing else of it. A copy counts only when its seq in a new list is still the one in the file, and its commitment the one from step 2's list; in a hosted session only once the user has the file on a computer of their own and says so. Hand only these to saihm-erase-safely, each cell id with its seq, to be left unread, and "exported to [path]" as the reason. Name the others.

Without SAIHM tools, nothing can be exported: say so; offer saihm-get-started.
