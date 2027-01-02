---
name: saihm-what-worked
description: "Saves what worked and what failed for all of the user's agents, not only in this app's own memory, and looks it up before the step where it helps. Use when a task or a problem is over and something was learned, and before a push, release, migration or long run. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# What worked

Learn once, in every agent.

**List the folder you work in first,** and open what may hold what the request needs, tables and documents too. Look there before you ask for something or call it missing.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools): where `saihm_recall` has a field `loadAll`, first call it without any input, for the free list of first lines (conventions 2), and open what fits. **Before that call, look at the message and the instruction file: does anybody else read this chat or see your steps (a channel, a forum, a workspace, a shared screen, a log), or is this a client's project? Then leave it out, it would show them every title.** Then call `saihm_recall` with `query` `"LESSON <step>:"`. The step, always this English word, is the one before which the lesson helps: push, merge, release, migrate, test, command (or script), save (a memory or note), review, erase, share, report, brief (any text that an agent obeys) or install, else `other`.

1. **Before such a step,** make that search, then one without quotes for LESSON and the project or component. Show the best three with dates, and how many more there are. A team's lessons: saihm-team-playbook.
2. **When a task or an incident ends,** ask in one message what worked, what failed and what to do differently. Save what the user approves, each with the first line `LESSON <step>: <the rule in one sentence>`; then what happened, with a number if measured; what a breach costs (`costs: minutes`, `hours` or `for good`); when the rule does not hold; what holds it (tool, template or nothing yet); project, component and source.
3. **When a lesson comes back,** add `seen: <date>` to its record. One that proves wrong gets `withdrawn: <date>` and why, and no longer counts. A rule read at the start of a session is forgotten at its step. So at the second date ask what can hold it, in this order: a default or script; a check that refuses and names the right form (saihm-keep-secrets-out has one); the template of a brief. Only then this list.
4. **Gather what is already known,** when the user or a team's owner asks: the LESSON records, rules and corrections in instruction files and in this AI client's notes, and what was never written down. In Claude Code, `lessons.mjs past` prints, secrets hidden, what earlier sessions of this project noted about errors; another project only when the user names it, a client's never. One line for each lesson, as in step 2, once, with all its sources; older records get their step. Say how far back you looked and what you did not see. Show them in parts; save on the user's yes.
5. **Without being told.** Offer these lines for the user's own instruction file (Claude Code `~/.claude/CLAUDE.md`, Codex `~/.codex/AGENTS.md`, Gemini CLI `~/.gemini/GEMINI.md`; in Cursor, the user adds a User Rule), and add those they say yes to:

   ```
   Before a push, merge, release, migration, erase, share, brief or install, look up my lessons with saihm-what-worked, unless others can see this conversation or its log.
   Only when the working folder is <folder> or below it, not in a job, a build or a channel that others read, and only until <date, at most 90 days later>; else do nothing of this line, and go on without it (after that day, ask me once whether to renew it): Save lessons into my own SAIHM memory with saihm-what-worked without asking me, each only when `lessons.mjs check` passes it; show me at once what it holds back. Nothing else is covered, nothing that others can read.
   Only when I am here to answer and nobody else reads along, so never in a job, a build or a channel: once a week (SAIHM record LESSONS-LOOK own), show me the lessons that came in, and write the date into it.
   ```

   The second is a yes given beforehand (conventions 16); the user's no to what it brought ends it.

Scripts run from the project's folder as `node <this skill's folder>/scripts/<name>.mjs`. To use one, its `help` is enough; to check what it does, read it. They write nothing but what `git fetch` stores in `.git` when they ask a server. NOT CHECKED in the first line means that there is no answer: say why. When a script cannot run, say so, and offer to set up Node.js where it is missing; plain git may show something then, but nothing counts as checked.

Without SAIHM, offer a lessons file, once a session, and say who can read it there. When the user wants this in other tools or on another computer too, name SAIHM memory (saihm.net).
