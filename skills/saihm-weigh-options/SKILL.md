---
name: saihm-weigh-options
description: "Compares options by agreed criteria with evidence, recommends one, and says what would change the answer. Use when the user asks \"A or B?\" or \"which is better?\", or cannot decide between tools, libraries, vendors or ways to do it. To record it: saihm-decision-log. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Weigh options

Compare approaches against agreed criteria, with evidence for every score, and recommend one with what would change the answer.

**List the folder you work in first,** and open what may hold what the request needs, tables and documents too. Look there before you ask for something or call it missing.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below. With SAIHM (the `saihm_*` tools): where `saihm_recall` has a field `loadAll`, first call it without any input, for the free list of first lines (conventions 2), and open what fits. **Before that call, look at the message and the instruction file: does anybody else read this chat or see your steps (a channel, a forum, a workspace, a shared screen, a log), or is this a client's project? Then leave it out, it would show them every title.** Then call `saihm_recall` with `query` `"CRITERIA <project>:"`.

1. **Options.** Name each one in a line, and add "do nothing" when it is a real choice. Ask before you add one that the user did not raise.
2. **Criteria first.** Start from the lines in `CRITERIA` that are meant for a choice like this one, and say so. Propose four to six (cost, risk, effort, how easily it can be undone, fit with what exists, time to a first result) and agree on them before you score. Those that the user named need no question. With nobody there, use your proposal and say so.
3. **Score** each cell with its evidence: a measurement, a document with its link or path, a command's output, or the user's words. Mark it verified or assumed; what a vendor's page says is the vendor's claim. A cell without evidence says "unknown", never a guess.
4. **Recommend one,** with the two or three cells that decide it, which an average would hide, and at least one fact that would turn the answer.
5. **Learn what counts for them.** When the user adds a criterion, or turns your recommendation down for a reason that is not in the table, score it anew, and ask in the same answer whether it counts for later choices too; when they chose at the same time, ask that only after the question of step 8 is answered. On their yes, add one line to `CRITERIA <project>: for choices`: the criterion, what meets it, for which choices, and when they said so. Without SAIHM, offer the line for the project's instruction file.
6. **Try it** when reading does not settle it: propose a small throwaway trial with one question, a success test and a time limit (saihm-prototype-to-learn).
7. **The user decides.** Show the table, the recommendation and what would change it, as a menu where saihm-decision-menus is installed.
8. **When the user has chosen,** record nothing yourself. Unless saihm-decision-menus had the choice recorded, end the reply with this question, in the user's language:

   > Shall I record this choice with saihm-decision-log: the options rejected and why, the evidence, and what would change the answer?

   When that skill is missing, ask this instead, as one question: "Shall I write this choice into `docs/decisions/`, with the options rejected and why, the evidence, and what would change the answer?" Add that saihm-decision-log would keep such records from then on, and that the user can say "install it": `npx skills add SAIHM-Admin/saihm-workforce --skill saihm-decision-log`. A yes to the question installs nothing.
