# A part of the memories, one file each

For single cell ids, or every memory that holds certain words. Step 1 of the skill comes first; offer a new folder in the user's home folder, `saihm-export-<date>`, by its full path, in place of one file.

1. **Count.** For cell ids, take each one's seq from the version listing (`saihm_recall` with `listOnly`), page by page as in step 2 of the skill. For a search there is no number yet, and nothing is read before the yes.
2. **Ask,** as the last thing in your reply, word for word:

   > Export [N memories | every memory that holds "[words]"] of the identity [first 8 characters of the agent ID] as plain-text files to [folder]? Reading them counts toward your SAIHM plan's usage. Each text passes through this conversation, so it reaches the provider of the AI model, and this tool may keep the conversation on this device. The files are not encrypted: whoever can open the folder, or a backup of it, can read them, and erasing a memory later does not reach them. Memories that hold a secret stay out unless you name them. Your key is not in the export. Reply yes to start.

   Only a yes to this question starts the export. Did the request itself order the export once you have said this? Then say it without the question and "Reply yes to start", and go on.
3. **Read** the memories by cell id, in small batches, or take them from a search whose answer was not cut and looked at all memories. One that holds a key, a password, a token or a connection string gets no file: the manifest and the reply name its cell id and the kind in square brackets, such as [AWS access key], never a character of it. Export it only on the user's yes to that one memory, and advise them to replace the secret, because it has been in this conversation.
4. **Write** each into a file of its own, `<number>-<first 12 characters of the cell id>.md`: the cell id, the seq and the time of the read, a line of dashes, then the text unchanged. Create the folder and the files for the user alone (`mkdir -m 700`, `chmod 600`). Write with your file tool, never with a shell command made from the text. In a text answer, `  | ` at the start of a line is a display mark: leave it out.
5. **Check each file.** Read it back and compare the whole text with the memory, word for word. Write it again where it differs.
6. **Manifest.** After each batch, bring `manifest.md` in the folder up to date: identity and scope, then one line for each memory: file, cell id, seq, its first line, and "written", "left out" (the kind of secret in place of the first line), "not found" or "failed" with the code. A later run goes on there: it asks step 2's question for what is left, writes what is missing or has another seq now, and names each file whose memory is gone.
7. **Report,** with numbers from the manifest and the files in the folder, word for word:

   > Exported [w] of [N] memories to [folder], read on [date and time]. Left out because they hold a secret: [l]. Not found: [n]. Failed or not read yet: [f]. [This is every memory in the scope. | This is not every memory in the scope.]

   "Every" only when the count of step 1 was complete, or the search was not cut and looked at all memories, and all of them are written. Name each missing one, with the reason.

The files stay on this machine: send, upload or commit none, and suggest deleting the folder when it has served.

**When the user wants to erase what was exported,** a copy counts only when the memory is marked "written", its file is still there, unchanged, and its seq in a new list is still the one in the manifest; in a hosted session only once the user has it on a computer of their own and says so. Hand only these to saihm-erase-safely, each cell id with its seq, and "exported to [folder]" as the reason. Name the others.
