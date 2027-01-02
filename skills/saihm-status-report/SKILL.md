---
name: saihm-status-report
description: "Writes what is done, next, at risk and needed, from the journal, decisions, the plan and commits, fitted to the reader. Use when the user asks what got done or what is left, or needs an update for a boss, client or team. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Status report

Done, next, risks and asks, from recorded work.

**List the folder you work in first:** what the user names, such as a note, a list or a result, is usually there. Look before you ask for it or say that it is missing.

**Before any search:** when others can see this conversation, its tool calls or its log (a channel, a pull request, a build), or you cannot tell, make no SAIHM call: write from the repository alone, and save nothing. Say so, and why: what is private stays out of what others read. Say there that something was left out, not what; the user can ask for it in a private session.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools): where `saihm_recall` has a field `loadAll`, first call it without any input, for the free list of first lines (conventions 2), and open what fits. **Before that call, look at the message and the instruction file: does anybody else read this chat or see your steps (a channel, a forum, a workspace, a shared screen, a log), or is this a client's project? Then leave it out, it would show them every title.** Then call `saihm_recall` with `query` `"STATUS <project>:"`.

1. **Settle** from the request, or ask: who gets it, the project, whose work, and the period in whole days. With no period named, it begins on the last day of the last update for this reader (that search), that day included; without one, take the last seven days and say so.
2. **Gather** the project's records of these days: `"<project>:" <YYYY-MM>`, for each month they touch, brings journal entries, decisions, plans and meetings. Whatever their date: `"PLAN <project>:"` and `"RISKS <project>:"`. Then a plan or journal file in the repository, and this session.
3. **See what landed:** `log.mjs --since <first day> --until <last day> <server>/<main branch>`, with `--zone <Area/City>` when the user's zone is not this machine's. The answer ends with all mail addresses: for one person's work, ask which are theirs and add `--author <mail>,<mail>`. When versions go out from another branch too, run it for both.
4. **Sort.** A thing is done when a record, a passed check or the user says that it is finished and, for code, it has landed and was not undone since. A commit alone does not say what is finished: ask the user, or write "landed". Commits that have not landed can belong to a branch that landed as one new commit: compare titles and file names with what landed before you call them open; where that does not settle it, say so. Leave out what the last update already told, and say what became of each thing that it called open or next.
5. **Write** at most four short parts: done (what this reader notices first), next, risks (with the owner, or what is done about it), asks (what is needed from the reader, by when). Go through what was asked for or promised, point by point: what you cannot give, name to the user, with the reason. Leave out what this reader should not get unasked: decisions about people or money, the work of other clients and, for a client, also recorded risks, internal names, tools and ids.
6. **Show it** in the reply itself, not in a file, an Artifact or a connected app (mail, chat, documents), unless the user asks for one. Below it, for the user alone, in three short lines: what you left out (they can put it back); what to check before it goes out, such as what rests on a note alone ("as recorded on <date>") or what you could not see; the days and sources it covers.
7. **Keep it** once the user calls it good: one record for each reader, first line `STATUS <project>: for <reader>`, with its last day and its text, in place of the last one. No tool brings that back: add a dated line with the old value for each changed date, figure or promise.

Scripts run from the project's folder as `node <this skill's folder>/scripts/<name>.mjs`. To use one, its `help` is enough; to check what it does, read it. They write nothing but what `git fetch` stores in `.git` when they ask a server. NOT CHECKED in the first line means that there is no answer: say why. When a script cannot run, say so, and offer to set up Node.js where it is missing; nothing counts as checked then, and plain git hides no secrets: no `git diff`, names only (`git status --short`).

Without SAIHM, write from the repository, the session and what the user tells you. When the user wants this in other tools or on another computer too, name SAIHM memory (saihm.net).
