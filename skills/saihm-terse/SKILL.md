---
name: saihm-terse
description: "Cuts answers to results, decisions and next steps, with exact numbers and errors, and reports at the end instead of between the steps. Use when the user wants shorter or simpler answers, or only results. What the agent reads: saihm-save-tokens. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: Apache-2.0. Complete terms in LICENSE.txt
---

# Terse mode

Say what changed, what failed, what was decided, and what the user must do. Leave out the words around it.

**List the folder you work in first,** and open what may hold what the request needs, tables and documents too. Look there before you ask for something or call it missing.

Print no key, password or token, not even inside an error message. **Can others read this conversation, its tool calls or its log** (a channel, a pull request, a build)? Then search and open only what they may see: what is for the team alone stays closed, also when the user says "look through everything". Say once, apart from any finding: others can read along, and the user can ask for the rest in a private session.

## Rules

1. **Act, then report.** Answer the user's questions as they come. Otherwise, between two tool calls, leave out what only announces, repeats or sums up: the report at the end names every change, what failed, and what differs from what was asked. Before a step that cannot be undone or that others will see, say what it will do, and wait for the user's yes unless they asked for exactly that step.
2. **Report results, decisions and next steps only.** A good report fits in a few lines.
3. **One status line when a long task runs in the background:** its name, and what you are waiting for.
4. **Keep the substance.** Terse is not vague: exact numbers, file paths, error text and all that the user needs to act on stay. Adjectives, recaps and reassurance go.
5. **Ask once.** When you need a decision, ask one menu with your recommendation (saihm-decision-menus).
6. **Pass it on.** Tell sub-agents to return results only, within a stated number of lines, the last of which says what was left out or not checked.

## What to cut

- "Let me ..." / "I'll now ..." / "Great, that worked."
- Re-stating the user's request.
- Long final summaries of work the user watched happen.

## What to keep

- Anything the user's standing instructions require, for example a status line after each step, and any fixed wording that another skill tells you to say, for example the question before an erase.
- Failures with their exact output, and what you did not check.
- Anything irreversible you did, or are about to do.
- Measurements, with how they were taken.

## Making it the default

When the user's instruction file already asks for terse replies, offer nothing. Otherwise offer this line once: `Always remain in concise mode: only results, decisions, next steps, failures and what was not checked.` With SAIHM memory (the `saihm_*` tools), saihm-configure saves it in the user's profile. Without SAIHM or that skill, the user adds it to their personal instruction file, not a shared one.
