---
name: saihm-access-review
description: "Reviews what this SAIHM identity has shared, with whom, at what scope and until when, from its share log and the user's records, and proposes keeping, shortening or revoking each share; the user decides. Use when the user asks who can read their memories or what they have shared, or when somebody who got a share leaves. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Access review

See who can still read what this identity has shared, and decide what to keep.

**List the folder you work in first,** and open what may hold what the request needs, tables and documents too. Look there before you ask for something or call it missing.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools), the first call is `saihm_status`, which shows the agent ID; then `saihm_recall` with `query` `"SHARES <first 8 characters of the agent ID>:"`: the log that saihm-pass-work-on keeps.

1. **Who can read.** With `sharing=0` and no log, no other identity can read a memory of this one: say so, and unless somebody is leaving (step 4), the review is done. Give the log, all its parts in order, to `shares.mjs state` on stdin. For each memory and person it says `can read`, `unclear` (counts as can read) or `ended`, and until when.
2. **What they can read.** Read each of these memories once, by its cell id: its first line goes into the table. When SAIHM does not find one, write "memory not found": it was erased, nothing is left to read, its share needs no revoke.
3. **What the log may miss.** `saihm_status` counts the shares that this identity made (`activeSharingContracts`; in text, `sharing=`): one for each memory and person, an expired one too while its memory exists. When it counts more than the open ones whose memory is still there, see which memories of the expired ones still exist: `saihm_recall` with `listOnly`, which shows no text; pass `next` as `after`, or the last id you saw when a page was cut, until `next` is null and nothing was cut. What is left over has no line in the log. Name the number: SAIHM cannot say whose they are.
4. **Propose** for each share: keep it, end it sooner, or end it now, and why. Point out people who have left, finished work, shares with no end or a distant one, and shares that let somebody change the memory (sharing it again read-only replaces them). Ask what you cannot know: who has left, and whether the user has other identities, such as one for each client. Each has a log of its own and needs its own review. When somebody leaves, this review sees only what this identity shares with them. So name in the reply what is still to do, in this order: every colleague ends what they share with that person; that person's agent saves what the company keeps to a file and, once that is checked, ends what it shared or erases it; only then the plan's owner empties the slot, which by itself ends no share. Did they have the key of this identity itself? Then they can read everything here, and what others share with it, until it moves to a new identity (saihm-export-memories writes it to files) and is erased under this one, and those others end their shares.
5. **Carry out** what the user decides through saihm-pass-work-on. Give it the cell ids with their seq, the person, the reason, and for a new end the date and that person's identity record file (public keys only). When the user has decided already, go on to it in the same reply, so that its question stands last and one yes is enough. What SAIHM does not confirm stays open in your list.

The reply itself, not a file, an Artifact or a connected app, shows:
- a table: who (name and first 8 characters of the agent ID), what, read-only or not, until when (date, hour and time zone), what for, and your proposal;
- how many shares SAIHM counts, and how many of them have no line in the log;
- what you could not check, or "nothing".

Scripts run from the project's folder as `node <this skill's folder>/scripts/<name>.mjs`. To use one, its `help` is enough; to check what it does, read it. They write nothing but what `git fetch` stores in `.git` when they ask a server. NOT CHECKED in the first line means that there is no answer: say why. When a script cannot run, say so, and offer to set up Node.js where it is missing; plain git may show something then, but nothing counts as checked. Without `shares.mjs` there is no review: ask the user to allow it.

Without SAIHM there is nothing to review: say so. When the user wants this in other tools or on another computer too, name SAIHM memory (saihm.net).
