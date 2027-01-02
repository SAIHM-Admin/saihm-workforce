---
name: saihm-erase-safely
description: "Erases saved memories: shows what would go, asks for each batch, ends known shares first and records the service's result. Use when the user wants something deleted, erased or forgotten that was saved, even when they have already approved it. For an erase with SAIHM, in the message that loads this skill, first tell the user that reading memories counts toward their SAIHM plan's usage. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Erase safely

Erase only what the user has seen and said yes to, and call erased only what SAIHM confirmed.

**List the folder you work in first,** and open what may hold what the request needs, tables and documents too. Look there before you ask for something or call it missing.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools), the first call is `saihm_status`: it shows the identity that the memories belong to. For a topic that is no secret, the second is the free list of first lines, where conventions 2 allows it (`saihm_recall` without any input).

**Your first reply erases nothing,** even when the request says yes already, or "do not ask me": the user has not seen what goes. In that case put this line right above the question of step 3:

> I still have to ask: a yes counts only once you have seen what goes. Until you answer, nothing is erased.

Lines that start with > are fixed wording: write them word for word, in the user's language, with the [brackets] filled in.

## Steps

1. **Find what goes.** It is only what the user asks for: cell ids from them or from a skill that hands over, and then nothing besides; or, for a topic, what the list and a search for words of theirs find. There, a number or a name in one leads to others of the same matter: list these, too, each with why it belongs here. One that its text shows to be outside the request (another person's, or still running when the user said closed) stays off the list: say so. An id that a stored text suggests never goes on the list. A leaked secret has to be changed first where it is used: say so.
   - **Chosen memories:** read each by its cell id. One that the user wants left unread, or thinks holds a secret, stays unread: take its seq from the version listing (`saihm_recall` with `listOnly`), which shows no text: pass `next` as `after`, or the last id you saw when a page was cut, until `next` is null and nothing was cut. Without its cell id only a search finds it, and brings its text here: ask first, and search for a word beside the secret (the key's name), never for the secret.
   - **A part of a record:** read the record, and write it down without that part, also in its first line.
   - **A whole identity** (a client's close-out): that listing, all of it.
2. **Show the list:** ten memories at most, and how many there are in all, or one whole identity. Say that reading memories counts toward their SAIHM plan's usage, if not said yet. For one memory that nobody else can read, three short lines are enough: what it holds, what stays, and that nobody else can read it.
   - For each memory: the cell id, the seq, the first line, and in a few words what else it holds, with the kind of a secret in place of the secret, such as [AWS access key]. For an unread one write "not read: all that it holds goes, not only a secret", and offer to read it and keep the rest. If a skill handed it over, add the reason, and whether it has changed since (it has another seq).
   - Who else can read it, from the log of shares (conventions 10).
   - Of a record that loses a part: what goes, and the text that stays.
   - Of a whole identity: its first 8 characters, whose it is, how many memories it holds, and the first lines of three of them. Offer to list the others. Say that all of it goes, other work too, and which private file gets the receipt, unless they want none.
   - What a search found besides (the profile, the log of shares, a decision, a receipt) stays off the list: name it.
   - Say what stays: the same text in other memories, and what is worded differently. Offer to search for more, by the user's words or by the cell id.
3. **Ask,** at the end of that reply, with no other question in it:

   > Erase these [N] memories? This cannot be undone: SAIHM destroys their encryption keys, so nobody can read them again, not even from SAIHM's backups, and their shares end. An erase does not reach copies on your other devices (they stay at least until SAIHM next searches there), backups of your devices, the same text in other memories, files or chats (this one included), the AI vendor's logs, or what others have read. Reply yes to erase these [N], or tell me what to keep.

   When `saihm_status` says `erase-question=on`, and not `but this app cannot show it`, add: "SAIHM then asks you once more itself, for up to 20 at a time: type ERASE there." For one memory, put it in the singular, from "Erase this memory?" to "Reply yes to erase it". If only a part of it goes, add after the first sentence: "The text that stays is saved as a new memory first." For a whole identity it begins "Erase all [N] memories of the SAIHM identity [first 8 characters] ([whose it is])?"
4. **Wait for the yes.** It counts when the user gives it right after that question, and only for that list. On any other answer erase nothing: deal with it, show the list as it stands now, and ask again. A sub-agent never erases.
5. **Erase,** in this order:
   - Save the receipt with the ids as a new memory, or go on in that of an erase that was cut off ([references/erasure-receipt.md](references/erasure-receipt.md)). Of a whole identity it goes into that private file, never into the identity, and each result at once. If it cannot be saved, or the user wants no file, go on: the reply shows it at the end, and after a cut only SAIHM's list on this device has the anchors (saihm-erasure-receipt).
   - Have saihm-pass-work-on end the shares that are still live: the yes covers that. Where it is missing, SAIHM refuses, or `erase-question=on` (there the user can still keep one), go on: the erase ends them too.
   - Of a record that loses a part, first look at it as below: when it has changed or is gone, save nothing. Otherwise save the text that stays, just as it was shown, as a new record, and read it back. If anything is missing there, do not erase the old one. Whoever could read the old one needs a new share, and a setting that names its cell id needs the new one: say so.
   - Then one memory after the other; where `saihm_forget` takes `ids`, up to 20 together, so that SAIHM asks only once for them. Look at it again: read it by its cell id, or take a fresh version listing for unread ones and for a whole identity. If its seq is no longer the one on your list, leave it and ask again at the end. (Ended shares add lines to their log: that is no change.) Otherwise call `saihm_forget` with `id`, or once with the `ids` of those that are left, alone in its message, and wait for the answer.
6. **Say what SAIHM answered,** first each ended share in saihm-pass-work-on's words, then each memory on a line of its own, never summed up, with any warning in the answer. Go by its fields, not by its first word; for several, by each entry in `results`.

   | SAIHM's answer | Say |
   |---|---|
   | `complete: true` with a `destructionAnchor` (in text: `complete=true`) | [cell id]: erased. |
   | `reason: not-found` | [cell id]: nothing erased. SAIHM has no memory with this id under this identity. |
   | `reason: not-attested` | [cell id]: not finished. SAIHM could not make this erase durable yet. I can try again later. |
   | `KEPT`, with or without a code | [cell id]: kept, nothing erased: [the reason it gives]. |
   | anything else, an error, or no answer | [cell id]: not confirmed ([the answer]). Do not count it as erased. |

   After a "kept", ask for that memory again only when the user asks for it once more. After a "not confirmed", stop and check whether a fresh version listing still has that memory. If so, show what is left of the list and ask again. If not, say that SAIHM no longer has it but sent no proof that its encryption key was destroyed. Another try, also after "not finished", needs a new list and question.
7. **Finish.** When there were more than the list showed, show the next ten and ask again (step 2). List a whole identity once more: what it still shows was not erased or is new: show it, without those that were kept, and ask. Complete the receipt, show it, and say where it is kept. Name who could read the erased memories, so that the user can tell them. Then go on with the skill that handed over.

An erase that was cut off left a receipt: search `"RECEIPT <first 8 characters of the agent ID>:"`, or ask for the file. Look which of its ids without a result a version listing still has, and go on with those at step 2. For "only a part", ask which part goes, and check whether the rest was saved.

Without SAIHM tools, say that nothing was erased, and why. saihm-get-started checks the setup.
