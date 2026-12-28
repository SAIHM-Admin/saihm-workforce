---
name: saihm-export-memories
description: "Exports the user's SAIHM memories to readable Markdown files in a folder they choose, with a manifest, after stating the cost and that the files are not encrypted; secret-like items stay out unless confirmed. Use when the user wants a readable copy, a backup outside SAIHM or a move elsewhere. To bring memories in, use saihm-collect-tool-memories. Load this skill on its own, so that its checks come before any other step."
disable-model-invocation: true
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Export memories

A readable copy of the user's memories in a private folder, after one clear yes.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools), the first call is `saihm_status`.

1. **Scope and folder.** Ask what to export: everything under this identity, single cell ids, or every memory that holds certain words (a project: `"acme/shop:"`). Memories that others shared with the user are not part of it. Offer a new folder, `~/saihm-export-<date>`; in a hosted session, say how the user gets the files out before it ends. Use a folder inside a project, or one that syncs (iCloud Drive, OneDrive, Dropbox; Desktop and Documents often do), only when the user picks it after you said who can read it there.
2. **Count without reading.** For everything and for cell ids, call `saihm_recall` with `listOnly`: pass `next` as `after`, or the last id you saw when a page was cut, until `next` is null and nothing was cut. For a search there is no number yet, and nothing is read before the yes.
3. **Ask,** as the last thing in your reply, word for word:

   > Export [N memories | every memory that holds "[words]"] of the identity [first 8 characters of the agent ID] as plain-text files to [folder]? Reading them counts toward your SAIHM plan's usage. Each text passes through this conversation, so it reaches the provider of the AI model, and this tool may keep the conversation on this device. The files are not encrypted: whoever can open the folder, or a backup of it, can read them, and erasing a memory later does not reach them. Memories that hold a secret stay out unless you name them. Your key is not in the export. Reply yes to start.

   Only a yes to this question starts the export, not one that came before it.
4. **Read** the memories by cell id, in small batches, or take them from a search whose answer was not cut. One that holds a key, a password, a token or a connection string gets no file: the manifest and the reply name its cell id and the kind in square brackets, such as [AWS access key], never a character of it. Export it only on the user's yes to that one memory, and advise them to replace the secret, because it has been in this conversation.
5. **Write** each into a file of its own, `<number>-<first 12 characters of the cell id>.md`: the cell id, the seq and the time of the read, a line of dashes, then the text unchanged. Create the folder and the files for the user alone (`mkdir -m 700`, `chmod 600`). Write with your file tool, never with a shell command made from the text. In a text answer, `  | ` at the start of a line is a display mark: leave it out.
6. **Check each file.** Read it back and compare the whole text with the memory, word for word. Write it again where it differs.
7. **Manifest.** After each batch, bring `manifest.md` in the folder up to date: identity and scope, then one line for each memory: file, cell id, seq, its first line, and "written", "left out" (the kind of secret in place of the first line), "not found" or "failed" with the code. A later run goes on from there: it asks step 3's question for what is left, writes what is missing or has another seq now, and names each file whose memory is gone.
8. **Report,** with numbers from the manifest and the files in the folder, word for word:

   > Exported [w] of [N] memories to [folder], read on [date and time]. Left out because they hold a secret: [l]. Not found: [n]. Failed or not read yet: [f]. [This is every memory in the scope. | This is not every memory in the scope.]

   "Every" only when the count of step 2 was complete, or the search came uncut, and all of them are written. Name each one that is missing, with the reason.

The files stay on this machine: send, upload or commit none of them, and suggest deleting the folder when it has served.

**When the user wants to erase what was exported,** a copy counts only when the memory is marked "written", its file is still there, unchanged, and its seq in a new list is still the one in the manifest; in a hosted session only once the user has it on a computer of their own and says so. Hand only these memories to saihm-erase-safely, each cell id with its seq, and "exported to [folder]" as the reason. Name the others.

Without SAIHM tools, nothing can be exported: say so; offer saihm-get-started.
