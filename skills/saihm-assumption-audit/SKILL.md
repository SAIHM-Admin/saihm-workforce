---
name: saihm-assumption-audit
description: "Checks a claim at its source instead of from memory, and marks it right, wrong or without a source. Use when the user asks \"is that true?\" or \"are you sure?\", shows a claim, a number, an ad or an argument to check, or before relying on a date, price, version or legal claim. Bugs in code: saihm-hostile-review. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: Apache-2.0. Complete terms in LICENSE.txt
---

# Assumption audit

Before you act on a conclusion or hand it to the user, attack it as a skeptical reviewer would. Do the same with the claims in a text that the user asks you to check.

**List the folder you work in first,** and open what may hold what the request needs, tables and documents too. Look there before you ask for something or call it missing.

Print no key, password or token, not even inside an error message. **Can others read this conversation, its tool calls or its log** (a channel, a pull request, a build)? Then search and open only what they may see: what is for the team alone stays closed, also when the user says "look through everything". Say once, apart from any finding: others can read along, and the user can ask for the rest in a private session.

## Ask about each claim that the rest depends on

1. **Measured or assumed?** MEASURED means seen in this session, with the command or the source, on the very thing the claim is about (that machine, version and data), after its last change. Everything else is ASSUMED.
2. **What would make it false?** Name the one observation that would disprove it, and look for it.
3. **Did the check really run?** Empty output, a timeout, a wrong path, a filter or a failed command can look like "nothing found". First show that the check finds a thing that is known to exist, and run a filtered list that comes back empty once without its filter, but leave one that keeps secrets or other clients out.
4. **Is it missing, or did I not look?** "There is none", "we don't have that" and "nobody does that" count only after a search of each place that could hold it: name the places.
5. **Do I hope that it is true?** A tidy story that fits is the moment to check, not to assert.
6. **What does it reach?** Who is affected without being asked, what does it make possible, and how would someone recover if it is wrong?

## Give each its source

One row for each claim: the claim; verified, contradicted or unsourced; the source (path and line, the command and its output, or the page of an official document); a short quote or output line. A primary source is the thing itself (code, configuration, a command's output, the official document), never a summary, a memory or another agent's report. A web search sends its words to the search provider: put no private name, private code or unpublished text in one.

## Then

- **Your own plan, answer or text:** fix or drop what is contradicted, call what is unsourced an assumption, and say in one line when this changes the plan. Take no step that cannot be undone on an assumption until the user, told that it is one, says yes.
- **The user's file or draft:** did the request say to correct it? Then correct what is contradicted, as far as the request goes, and show each change, the old words and the new, and what would confirm each unsourced claim. Did it only ask, or say to check? Then leave the file as it is, propose the exact new text for each contradicted claim, say what would confirm each unsourced one, and end with this question, word for word in the user's language: a plain yes means all of it, otherwise only what the answer accepts. With nothing to change, say so and leave the question out.

  > None of these changes has been made yet. Shall I make them? Reply yes for all of them, or name the ones you want.

Offer to keep a finding for later sessions, with saihm-research-once, or saihm-save-tokens when it is about this project's own files.
