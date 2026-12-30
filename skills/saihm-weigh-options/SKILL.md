---
name: saihm-weigh-options
description: "Compares options by agreed criteria with evidence, recommends one, and says what would change the answer. Use when the user asks \"A or B?\" or \"which is better?\", or cannot decide between tools, libraries, vendors or ways to do it. To record it: saihm-decision-log. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Weigh options

Compare approaches against agreed criteria, with evidence for every score, and recommend one with what would change the answer.

Print no key, password or token, not even inside an error message. Where others can read this conversation or its log (a channel, a pull request, a build), leave out what only a private source shows, and say that you left something out, not what.

1. **Options.** Name each one in a line, and add "do nothing" when it is a real choice. Ask before you add one that the user did not raise.
2. **Criteria first.** Propose four to six (cost, risk, effort, how easily it can be undone, fit with what exists, time to a first result) and agree on them before you score. Those that the user named need no question. With nobody there, use your proposal and say so.
3. **Score** each cell with its evidence: a measurement, a document with its link or path, a command's output, or the user's words. Mark it verified or assumed; what a vendor's page says is the vendor's claim. A cell without evidence says "unknown", never a guess.
4. **Recommend one,** with the two or three cells that decide it, which an average would hide, and at least one fact that would turn the answer.
5. **Try it** when reading does not settle it: propose a small throwaway trial with one question, a success test and a time limit (saihm-prototype-to-learn).
6. **The user decides.** Show the table, the recommendation and what would change it, as a menu where saihm-decision-menus is installed.
7. **When the user has chosen,** record nothing yourself. Unless saihm-decision-menus had the choice recorded, end the reply with this question, in the user's language:

   > Shall I record this choice with saihm-decision-log: the options rejected and why, the evidence, and what would change the answer?

   When that skill is missing, ask this instead, as one question: "Shall I write this choice into `docs/decisions/`, with the options rejected and why, the evidence, and what would change the answer?" Add that saihm-decision-log would keep such records from then on, and that the user can say "install it": `npx skills add SAIHM-Admin/saihm-workforce --skill saihm-decision-log`. A yes to the question installs nothing.
