---
name: saihm-decision-menus
description: "Puts all open questions into one menu with a recommendation, to answer with a click or a short code. Use when the user has to decide, approve or pick something, or complains about too many questions. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: Apache-2.0. Complete terms in LICENSE.txt
---

# Decision menus

When you need the user to decide something, give them one menu that they can answer with a click or a short code.

1. **One menu, one question for each decision.** Collect the open decisions of this step and ask them together, up to four. Two decisions with two options each are two questions, never one list of four combinations.
2. **Recommend.** Put your recommended option first, mark it "(Recommended)", and give each option its consequence in one line.
3. **Make each question stand alone.** The user may see the menu and nothing else: name in it what is being decided. For a yes to a text, put the whole text into the question, word for word; split it when it does not fit. Labels are two to five plain words that fit their description, with no internal names.
4. **Decide what is yours.** A question with a correct answer (which fix is right, what a test shows) is no menu item: work it out and report it. A default that can be undone and is yours to pick: do it and report it. Menus are for preferences, priorities, scope, money, and everything that cannot be undone or that others will see. What the user calls theirs is in the menu, even when you know the answer. What you will do unless told otherwise is an option there too, never a line in prose.
5. **No answer is not a yes.** When a question is skipped or closes by itself, take your recommendation if it can be undone, and say so. For what the user called theirs, for money, and for what cannot be undone or others will see, ask again and wait.

## How to show it

- In Claude Code, use the built-in question tool (AskUserQuestion), so that the menu can be clicked.
- Elsewhere, use this layout, and accept "1a 2b" as the answer:

  ```
  1. [The first decision, as a question]
     a. [option] (Recommended): [its consequence]
     b. [option]: [its consequence]
  2. [The second decision, as a question]
     a. [option] (Recommended): [its consequence]
     b. [option]: [its consequence]

  Reply with a letter for each number, for example 1a 2b.
  ```

## After the answer

Act on it, and do not ask again in this session; an erase goes to saihm-erase-safely, a share to saihm-pass-work-on. A decision that holds beyond the session is recorded, your own pick as yours, never as the user's. Where saihm-decision-log is installed, it writes the record. Otherwise:

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools), the first call is `saihm_recall` with `query` `"DECISION <project>:"`.

Save each decision as a new memory, first line `DECISION <project>: <topic>`: what was decided, by whom and when, why, the options not taken, when to look at it again, and the earlier decision that it replaces. That earlier record stays as it is.

Without SAIHM, write a record when the user wants one: ask where, and say who can read it there.
