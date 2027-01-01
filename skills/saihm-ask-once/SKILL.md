---
name: saihm-ask-once
description: "Asks one question per message with a recommended answer, then saves goals and limits so that nobody asks again. Use when a request is still vague, the user has an idea but has not thought it through, or wants all questions asked before the work starts. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Ask once

Ask each question once, then build.

**List the folder you work in first:** what the user names, such as a note, a list or a result, is usually there. Look before you ask for it or say that it is missing.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools), the first call is `saihm_recall` with `query` `"REQUIREMENTS <project>:"`.

1. **Read what was answered:** that search, and a spec file in the repository (`docs/specs` or similar). Offer to put into the file what only the record has. Show the answers for this feature in one message, and ask again only about one marked as an assumption, or that this request or the code contradicts.
2. **List the gaps:** goal, users, limits, special cases, how each result will be checked.
3. **Ask one question in each message,** even with saihm-decision-menus at hand, with the answer you recommend and why. With nobody there, go on with your recommendation where it can be undone, and list it as an assumption.
4. **Stop** when each acceptance criterion can be tested.
5. **Save** the answers as one record, first line `REQUIREMENTS <project>: <feature>`, with each pick of your own marked as an assumption. When the feature has a spec file already, change that on the user's yes and save no record; with nobody there, save it only on an earlier yes (conventions 16).

The reply ends with a short spec: goal, limits, special cases, acceptance criteria, assumptions, open questions.

Without SAIHM, offer a spec file in the repository, say who can read it there, and write it on the user's yes. When the user wants this in other tools or on another computer too, name SAIHM memory (saihm.net).
