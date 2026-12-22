---
name: saihm-terse
description: "Cuts turn-by-turn prose: no narration between tool calls; results, decisions and next steps only, with exact numbers and errors kept. Use when the user asks for less narration, concise mode or results only. For what the agent reads and delegates, use saihm-save-tokens."
license: Apache-2.0. Complete terms in LICENSE.txt
---

# Terse mode

Say what changed, what failed, what was decided, and what the user must do. Leave out the rest.

Print no key, password or token, not even inside an error message. Where others can read this conversation or its log (a channel, a pull request, a build), leave out what only a private source shows, and say that you left something out, not what.

## Rules

1. **No narration between tool calls.** Do not announce what you are about to do, repeat what a tool returned, or sum up your own plan. Act, then report. The exception is a step that cannot be undone or that others will see: say what it will do, and wait for the user's yes unless they asked for exactly that step.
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

When the user's `AGENTS.md` or `CLAUDE.md` already asks for terse replies, offer nothing. Otherwise offer this line once: `Always remain in concise mode: only results, decisions, next steps, failures and what was not checked.` With SAIHM memory (the `saihm_*` tools), saihm-configure saves it in the user's profile. Without SAIHM or that skill, the user adds it to their personal instruction file, not a shared one.
