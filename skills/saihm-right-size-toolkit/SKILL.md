---
name: saihm-right-size-toolkit
description: "Says which skills, plugins and MCP servers to keep, switch off or start by hand; the user applies each change. Use when too many of them or of other add-ons are installed, the agent picks the wrong one, or descriptions get cut. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Right-size the toolkit

Keep what fits the work, and switch the rest off or to manual use.

Print no key, password or token, not even inside an error message. Where others can read this conversation or its log (a channel, a pull request, a build), leave out what only a private source shows, and say that you left something out, not what.

1. **List what is installed** from names and descriptions: skills, plugins and MCP servers. [references/switches.md](references/switches.md) says where Claude Code and Codex show them. The user types slash commands: ask for their output.
2. **Weigh each one:** the size of its name and description, the AI client's own figures on cost and use, and the user's main jobs. Ask for the jobs in one question, or take them from recent work and say that it is a guess.
3. **Recommend,** with a reason for each name:
   - keep: it is used, or fits a job;
   - off: it fits no job and, where the client counts use, was never used;
   - manual only: it deploys, publishes, erases or shares, so it must not start by itself (a setting of Claude Code; in Codex, keep it or turn it off);
   - one of two that look alike: read these two skills, and no others, and say what only the one you would drop can do.

   Keep a skill that asks before such a step, like saihm-erase-safely, saihm-pass-work-on or saihm-keep-secrets-out: the erase and share tools work without it too, and other skills hand work to it. A memory server, whichever it is, can look idle for a week and still hold what later sessions need: propose to switch it off only when the user no longer wants what it holds.
4. **Look for what would break.** Search the folders of the skills that stay, the instruction files and the definitions of sub-agents for what names or needs a skill, plugin or server that you would turn off or make manual only.
5. **Show the table** in the reply, before any change:

   | Skill, plugin or server | Action | Reason |
   |---|---|---|
   | [name] | keep | [the job it fits] |
   | [name], [name] | off | [why they fit no job] |
   | [name] | [manual only; in Codex: off] | [what it does]: it must not start by itself |

   What would break: [each skill or file that names or needs one, and what it loses; or: nothing; or: not checked, and why]

   Every name stands in the table. Names with the same action and reason can share a row, but never write "the rest", "others" or a number in their place. End the reply with this question:

   > None of these changes has been made yet. Is the table right for every name in it? Reply yes, or tell me what to change, and I will show you the exact changes to make.

   Leave the question out when nothing changes, and for one or two names, where you show the exact changes at once.
6. **Show the exact changes** on the answer, and how to undo them, as [references/switches.md](references/switches.md) gives them for this AI client. The user makes each one. Open no settings file yourself, because it can hold identity values, and delete or uninstall nothing.
