# Erasure receipt

It records what SAIHM answered for each memory and nothing of what the memories said: no first lines, no quotes, no names from them, even where the user's request used such words.

The first line is `RECEIPT <first 8 characters of the agent ID>: <date> <label>`, with a label in general words, such as "old drafts" or "a leaked key". Below the line on time and tool:

```
Reason: [general words]. Yes given: [date, time and time zone].
To erase: [full cell ids; "only a part" beside a record whose other text stays]
Could read them: [cell id: name, first 8 characters of the agent ID, from the log of shares; "perhaps" where the log has no result for that share], or nobody known.
[cell id], seq [n]: erased. Anchor: [destructionAnchor]. Shares removed: [sharesPurged]. At: [at].
[cell id], seq [n]: nothing erased, not finished or not confirmed: [SAIHM's answer].
Erased: [n] of [n].
An erased memory cannot be read again, not even from SAIHM's backups. This does not reach copies on other devices (they stay at least until SAIHM next searches there), backups of devices, the same text in other memories, files or chats, the AI vendor's logs, or what others have read.
This is SAIHM's own report on destroying its key for each memory.
```

- A memory counts as erased only after `complete: true` with a `destructionAnchor`. Copy the anchor exactly. Where a tool shows only text, `complete=true` counts, and an anchor that the text lacks is "not shown by this tool".
- Save it down to "Could read them:" before the first erase, and the results when the erase ends or stops. A later result is a new line; the lines above it stay.
- The receipt stands in the identity that held the memories. That of a whole identity never does, since everything there goes: write it, each result at once, into a private file outside git folders and folders that others can open, say which, and show it in the reply.
- An id under "To erase" without a result was cut off. If SAIHM still has it, it was not erased. If the version listing no longer has it, write "gone, result not recorded".
