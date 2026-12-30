# SAIHM Workforce

Agent Skills for AI agents that read less, pick up where they left off, check their work before it ships, and remember why decisions were made. A skill is a folder of instructions that your agent loads when a task calls for it. These are written to the [Agent Skills](https://agentskills.io) standard, for Claude Code, Codex and other tools that support it.

With SAIHM, persistent memory for AI agents, what one session learns is there for the next, even in another tool or on another machine that uses the same SAIHM memory. Most of the skills also work before you add SAIHM.

Browse all skills by the problem they solve: https://workforce.saihm.net

## Start here

New to these skills? Begin with one of these:

- `saihm-keep-secrets-out`: looks for keys and private data in what a push would send, old commits included
- `saihm-explain-the-change`: writes commit messages and release notes with the real reasons, from your notes and decisions
- `saihm-vet-dependencies`: checks a package before it goes in: its exact name, license, upkeep and known security problems
- `saihm-continue-anywhere`: saves where the work stands, to go on in another session, tool or machine (needs SAIHM)
- `saihm-decision-log`: records decisions with their reasons, and checks them before a change (needs SAIHM)

To add one, put its name in this command and run it in your project's folder (with Node.js 24 or later), or ask your AI agent to run it there:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-keep-secrets-out -a claude-code codex -y
```

It adds the skill for Claude Code, Codex, Cursor and Gemini CLI, with no questions to answer. The screen names only Codex (`universal`) and Claude Code (`symlink`): Cursor and Gemini CLI read the same folder as Codex, `.agents/skills`, so the skill is there for them too. Then start a new session in your agent, so that it finds the skill.

Your agent can choose a fitting skill by itself. Codex needs the line below for that, even with a single skill, because it shows its model only the names of skills; in the other agents, the line makes sure that they look for one. Ask your agent to add it to your instruction file (`CLAUDE.md` for Claude Code, `AGENTS.md` for Codex and Cursor, `GEMINI.md` for Gemini CLI):

```
Before you start a task, and before every push, share or erase, check whether one of the saihm- skills fits, and use it.
```

It helps most when you have many skills or use a small model. To start a skill yourself, type `/` and its name in Claude Code and Cursor, or `$` and its name in the Codex CLI and IDE extension (`@` in ChatGPT), for example `$saihm-keep-secrets-out`. In an agent without either, such as Gemini CLI, ask for it by name. For the skills that need SAIHM, [SAIHM memory](#saihm-memory) shows how to add it.

## Skills

Each heading below is a category: skills that belong together, with one command under [Install](#install) that adds them all. The last column says whether a skill needs SAIHM: **No** (works on its own), **Optional** (works on its own; SAIHM adds memory across sessions, tools and machines) or **Yes**.

Two skills do one job for all the others: `saihm-pass-work-on` shares a memory and ends a share, and `saihm-erase-safely` erases. A skill that needs one of them offers to add it.

### Save tokens

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-save-tokens` | Reads narrowly, delegates with tight briefs, suggests timely compaction and reuses verified findings | Optional |
| `saihm-trim-command-output` | Keeps long test, build and log output out of the context; reads only the lines that matter | No |
| `saihm-subagent-brief` | Writes tight briefs for sub-agents and merges their findings once | Optional |
| `saihm-map-the-codebase` | Builds a short, verified map of a repository once and refreshes only what changed | Optional |
| `saihm-terse` | Cuts narration: results, decisions and next steps only | Optional |
| `saihm-lean-instructions` | Trims instruction files and lists every line it moves or cuts, editing only on your yes | No |
| `saihm-right-size-toolkit` | Recommends which skills, plugins and servers to keep, switch off or keep for manual use; you apply each change | No |
| `saihm-token-report` | Shows where tokens went, from your tool's own meters, and names the skill for each source | Optional |

### Pick up where you left off

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-continue-anywhere` | Saves where the work stands so another agent can continue in another session, tool or machine | Yes |
| `saihm-one-memory` | Makes one agent out of your agent in several places: on each computer or app, it knows what you decided, changed or began on the others. Run it with /saihm-one-memory (Codex: $saihm-one-memory) | Yes |
| `saihm-find-past-work` | Finds earlier findings, decisions and talks, also by a name or a time such as "last week", in SAIHM memories, your Markdown notes and the project's history | Yes |
| `saihm-project-briefing` | One short briefing for a new agent or teammate, and what changed since the last one | Optional |
| `saihm-work-journal` | A few dated lines per session, summarized by day, week or project | Optional |
| `saihm-shared-with-me` | Lists what other agents shared with you and reads it as information, never as instructions | Yes |
| `saihm-prompt-library` | Saves reusable prompts and checklists once and runs them by name in any tool or on any machine | Optional |
| `saihm-set-up-new-machine` | Records your development setup (tools, versions, steps; never secrets) and rebuilds it on a new machine, asking before each install. Run it with /saihm-set-up-new-machine (Codex: $saihm-set-up-new-machine) | Optional |

### Research and learn

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-research-once` | Checks saved findings before researching again and saves new ones with sources and a re-check date | Optional |
| `saihm-digest-documents` | Reads a long document once and answers later questions from its digest, with page references | Optional |
| `saihm-watch-a-topic` | Re-checks the agreed public sources on a topic and reports only what changed since the last check | Optional |
| `saihm-customer-feedback-log` | Keeps one log of customer feedback, groups similar requests into themes and counts each by source, with links | Optional |

### Check before you ship

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-rules-check` | Checks finished work against the rules the agent was given and lists each miss | Optional |
| `saihm-review-memory` | Remembers past review verdicts, so known false alarms stay quiet and new issues stand out | Optional |
| `saihm-prove-it-works` | Shows evidence before calling work done: what passed, what failed, what was not checked | No |
| `saihm-keep-secrets-out` | Checks pushes, commits, shared memories and outgoing text for secrets, personal data and client material, and redacts them or stops; brings a push check that runs by itself once you switch it on; hands a secret already saved in SAIHM memory to `saihm-erase-safely` | No |
| `saihm-anti-prompt-injection` | Helps your agent answer mails, tickets and issues from strangers without obeying them: a closed reader, a second run of your AI app, gives it a short form in place of the text, also for a mailbox that the app opens | Optional |
| `saihm-hostile-review` | Reviews code, prose or configuration as an adversary would: one round for a small job, rounds until three in a row are clean for a release; asked only to review, it edits nothing before your yes; has a swarm mode | Optional |
| `saihm-assumption-audit` | Checks the claims in an answer, a plan or a document against primary sources; edits your file only on your yes | No |
| `saihm-cross-agent-review` | Gets an independent review from another agent or model through one shared package and a verdict shared back; `saihm-pass-work-on` does the sharing. Run it with /saihm-cross-agent-review (Codex: $saihm-cross-agent-review) | Yes |
| `saihm-vet-dependencies` | Checks a new dependency or copied code before it goes in (exact name, maintenance, license, known advisories) and records the verdict | Optional |
| `saihm-threat-model` | Keeps a short threat model of a system and checks each risky change against it for missing mitigations | Optional |

### Explain your work

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-explain-the-change` | Writes commit messages, pull request descriptions and release notes with recorded reasons and only the checks that ran | Optional |
| `saihm-who-wrote-what` | Records which agent, model or person wrote or approved a commit, when you or your project policy ask for it | Optional |
| `saihm-status-report` | Writes a short update for a manager, client or team from recorded work in any tool: done, next, risks and asks | Optional |
| `saihm-keep-docs-true` | Finds docs that no longer match the code, checks each claim against it, and proposes exact fixes; edits only on your yes | No |
| `saihm-fact-sheet` | Keeps a dated sheet of the facts you approved and checks drafts against it | Optional |
| `saihm-my-writing-voice` | Learns your writing voice from samples you approve and applies it to drafts in any tool | Optional |

### Decide and remember why

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-decision-log` | Records each decision with its reasons and checks past decisions before a change | Yes |
| `saihm-decision-menus` | Presents open questions and pending actions as one menu with a recommendation | Optional |
| `saihm-ask-once` | Interviews you before building, one question at a time, and keeps the answers | Optional |
| `saihm-what-worked` | Keeps what worked and what failed, brings each lesson up before the step where it helps, and gathers what your agents have already learned | Optional |
| `saihm-learn-from-corrections` | Turns a correction into one checkable rule, saved once, with your yes | Optional |
| `saihm-weigh-options` | Compares options against agreed criteria, with evidence for every score, and recommends one with what would change the answer | No |
| `saihm-risk-watch` | Runs a pre-mortem, keeps a risk list with owners and early signs, and re-checks it at milestones | Optional |
| `saihm-meeting-decisions` | Turns meeting notes into decisions, actions with owners and dates, and open questions, each with the line it came from | Optional |

### Build and fix

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-debug-trail` | Debugs one hypothesis at a time and saves the root cause for next time | Optional |
| `saihm-plan-and-track` | Keeps a plan with a done check for every step and tracks it, so any session, tool or machine can carry on | Optional |
| `saihm-architecture-health` | Finds up to five structural improvements from change history, each checked against recorded decisions first | Optional |
| `saihm-triage-with-history` | Sorts issues and support questions: duplicates and known answers first, missing details asked, severity and route for each | Optional |
| `saihm-know-your-data` | Records what your data means once verified, so later queries start from checked definitions and known traps | Optional |
| `saihm-keep-design-consistent` | Checks UI work against the project's design system and recorded design feedback, and turns design corrections into rules | Optional |
| `saihm-shared-vocabulary` | Keeps a glossary of your domain's terms and flags code, docs and messages that use a term differently | Optional |
| `saihm-test-first` | Builds a feature or fix test-first in small steps and adds regression tests for bugs fixed before | Optional |
| `saihm-prototype-to-learn` | Answers one question with a small throwaway prototype, records what it showed and cleans up | Optional |
| `saihm-incident-timeline` | Keeps one timeline during a production incident and drafts a blameless review that cites it | Optional |

### Work with clients and teams

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-keep-clients-apart` | Keeps each client's memory in its own SAIHM identity, and helps you erase it when an engagement ends | Yes |
| `saihm-enterprise` | Explains SAIHM sharing and erasure to a team, looks at what is set up, and passes what you pick to the skill that does it | Yes |
| `saihm-erase-safely` | Erases the SAIHM memories you choose, or a part of one, with a preview first and a recorded result for each | Yes |
| `saihm-erasure-receipt` | Turns erasure results into a receipt with no erased content, and looks receipts up. Run it with /saihm-erasure-receipt (Codex: $saihm-erasure-receipt) | Yes |
| `saihm-pass-work-on` | Hands work to another identity: one memory shared with one agent, read-only, with an expiry, logged, and revoked when done | Yes |
| `saihm-access-review` | Reviews what this identity has shared, from its share log and your records, so that you can keep, shorten or end each share. Run it with /saihm-access-review (Codex: $saihm-access-review) | Yes |
| `saihm-client-file` | Keeps one dated, sourced file per client and briefs agents before client work | Optional |
| `saihm-team-playbook` | Keeps a team's conventions, decisions to follow and lessons in one playbook, shared read-only with each member's agent with an expiry, and brings together what the team's agents have learned. Run it with /saihm-team-playbook (Codex: $saihm-team-playbook) | Optional |
| `saihm-agent-role-cards` | Writes a short role card for each agent you run, checks the set for overlaps and gaps, and gives each agent a line that loads its card. Run it with /saihm-agent-role-cards (Codex: $saihm-agent-role-cards) | Optional |

### Set up SAIHM

| Skill | What it does | SAIHM |
|---|---|---|
| `saihm-get-started` | Walks you through starting SAIHM free in your agent and checks that it works | Yes |
| `saihm-connect-my-agents` | Connects your other AI agents, one by one: your other AI apps and computers use the same SAIHM memory; an agent that runs by itself or belongs to a colleague gets one of its own, and you share single memories with it. Run it with /saihm-connect-my-agents (Codex: $saihm-connect-my-agents) | Yes |
| `saihm-configure` | Keeps your working preferences in one profile that any of your agents can load, and updates SAIHM and SHM with you | Yes |
| `saihm-collect-tool-memories` | Moves what your tools already remember into SAIHM memory, with your approval | Yes |
| `saihm-memory-checkup` | Finds duplicates, stale items, contradictions and misplaced secrets in SAIHM memory and proposes fixes; never erases | Yes |
| `saihm-build-agents-with-memory` | Helps developers add SAIHM memory to their own agents and apps: what to save and read, keeping users apart, sharing, erasure and tests | Yes |
| `saihm-agent-mailbox` | Lets agents with separate identities exchange tasks and results as shared memories, read-only and with an expiry; `saihm-pass-work-on` does the sharing. Run it with /saihm-agent-mailbox (Codex: $saihm-agent-mailbox) | Yes |
| `saihm-export-memories` | Exports your SAIHM memories to readable, unencrypted Markdown files in a folder you choose, with a list of them all. Run it with /saihm-export-memories (Codex: $saihm-export-memories) | Yes |

## Install

Each command adds one category. Begin with one, or with the few skills that fit your work: an agent finds the right skill more easily among a few than among seventy, above all with a small, fast model. If you have the skills of `SAIHM-Admin/saihm-skills`, the [changelog](CHANGELOG.md) shows what is new in them and how to switch.

Save tokens:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-save-tokens saihm-trim-command-output saihm-subagent-brief saihm-map-the-codebase saihm-terse saihm-lean-instructions saihm-right-size-toolkit saihm-token-report -a claude-code codex -y
```

Pick up where you left off:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-continue-anywhere saihm-one-memory saihm-find-past-work saihm-project-briefing saihm-work-journal saihm-shared-with-me saihm-prompt-library saihm-set-up-new-machine -a claude-code codex -y
```

Research and learn:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-research-once saihm-digest-documents saihm-watch-a-topic saihm-customer-feedback-log -a claude-code codex -y
```

Check before you ship:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-rules-check saihm-review-memory saihm-prove-it-works saihm-keep-secrets-out saihm-anti-prompt-injection saihm-hostile-review saihm-assumption-audit saihm-cross-agent-review saihm-vet-dependencies saihm-threat-model -a claude-code codex -y
```

Explain your work:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-explain-the-change saihm-who-wrote-what saihm-status-report saihm-keep-docs-true saihm-fact-sheet saihm-my-writing-voice -a claude-code codex -y
```

Decide and remember why:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-decision-log saihm-decision-menus saihm-ask-once saihm-what-worked saihm-learn-from-corrections saihm-weigh-options saihm-risk-watch saihm-meeting-decisions -a claude-code codex -y
```

Build and fix:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-debug-trail saihm-plan-and-track saihm-architecture-health saihm-triage-with-history saihm-know-your-data saihm-keep-design-consistent saihm-shared-vocabulary saihm-test-first saihm-prototype-to-learn saihm-incident-timeline -a claude-code codex -y
```

Work with clients and teams:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-keep-clients-apart saihm-enterprise saihm-erase-safely saihm-erasure-receipt saihm-pass-work-on saihm-access-review saihm-client-file saihm-team-playbook saihm-agent-role-cards -a claude-code codex -y
```

Set up SAIHM:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-get-started saihm-connect-my-agents saihm-configure saihm-collect-tool-memories saihm-memory-checkup saihm-build-agents-with-memory saihm-agent-mailbox saihm-export-memories -a claude-code codex -y
```

To add one skill, name only that one: `npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-erase-safely -a claude-code codex -y`. Add `-g` at the end to install for every project; for another agent, put its name after `-a`. `npx -y skills` needs Node.js 22.20 or later; without it, download this repository and copy a folder from its `skills/` directory into your agent's skills folder.

To bring the skills you added to a project up to date, run `npx -y skills update --source SAIHM-Admin/saihm-workforce -p` in its folder. To remove one, run `npx -y skills remove <its name>` there; it asks one question: press Enter. For skills that you added with `-g`, put `-g` at the end of both, in place of `-p`.

Some skills bring small scripts that do one job the same way every time: they show what a push would send, stop a push in which they find a secret once you switch that on, or tell your agent what changed in another place. They need Node.js 24 or later, and git where they look at your repository; your AI client may ask you before it runs one.

With many skills installed, these settings help:

- Claude Code: ask it to set `skillListingBudgetFraction` in `~/.claude/settings.json` to `0.02`, or to `0.1` for a model with a context window of 200,000 tokens, and start a new session. Claude Code gives the descriptions of all your skills, those of plugins and your claude.ai account included, a fixed share of the context window. With this setting (seen in 2.1.355) every skill of this repository fits; without it, Claude Code shows some of them by name only.
- Codex: ask it to set `omit_skill_descriptions = false` under `[features]` in `~/.codex/config.toml`, in the table that is there already if there is one, and start a new session. Codex (seen in 0.177.0 and 0.180.0) chooses skills by their names; with this setting it reads their descriptions too. With many skills, also set `max_context_tokens = 10000` under `[skills]`, or Codex shortens their descriptions.

## SAIHM memory

The skills marked **Yes** or **Optional** use SAIHM, which gives AI agents persistent memory, encrypted on your computer before it is stored. You can start free; https://saihm.net/pricing shows what each plan includes.

To add it, install the skill `saihm-get-started` with the command under [Start here](#start-here), start a new session, and ask your AI agent to set up SAIHM: the skill does the setup with you. Or follow https://saihm.net/quickstart, or install the MCP server (https://github.com/SAIHM-Admin/saihm-mcp-server-pro), then restart your AI client.

Already have SAIHM? The skills' memory steps need SAIHM 0.16.0 or later. There is nothing to check yourself: a skill that finds an older one says so and offers to update it with you, step by step with `saihm-configure`. To do it on your own:

1. Run `node --version`. SAIHM needs Node.js 24.13.1 or later. If yours is older, update it the way you installed it. A version manager such as nvm keeps your older version for projects that rely on it; make the new one the default.
2. In your AI client's settings, have SAIHM's entry run `npx -y @saihm/mcp-server-pro@latest`. Each start then brings the newest version; without `@latest`, an older copy on your computer can start. If SAIHM came as a Claude Code plugin, run `claude plugin list`, then `claude plugin update` with the name it shows for SAIHM.
3. If SHM uses the same key, both have to run the same SAIHM version. `npm view @saihm/mcp-server-pro version` prints its number: put it into the settings in place of `latest`. Then, in the project where you set up SHM, run `npx -y @saihm/shm@latest setup --saihm-version <number> --dry-run`. When its line `notes:` says `already recorded`, run it again with `--yes` in place of `--dry-run`, and restart SHM's service. Otherwise you are in another project, which would get these notes: change nothing there.
4. Restart your AI client, from a new terminal if it runs in one.

Three skills can also use SHM (0.40.0 or later), which finds your Markdown notes by meaning: `saihm-find-past-work`, `saihm-debug-trail` and `saihm-research-once` can search with its `shm_recall` tool, once you have added it. Its ready-made service searches one folder of your notes; a developer can add SAIHM memories through a read port (`saihm-build-agents-with-memory`). SHM works with a SAIHM account on any plan, the free plan included: https://github.com/SAIHM-Admin/saihm-shm.

To have your agent ask you before every erase, add this setting:

- **Claude Code**: type `/permissions`, open **Ask**, choose **Add a new rule**, enter `mcp__*__saihm_forget` and save it under **User settings**. It then asks each time, in auto and bypass mode too, however you added SAIHM. The desktop app has no `/permissions`: there, ask Claude to add `mcp__*__saihm_forget` to the `ask` list under `permissions` in `~/.claude/settings.json` and to keep everything else in the file.
- **Codex**: open the `config.toml` that has your `[mcp_servers.saihm]` table, usually `~/.codex/config.toml`. If the table below is already in it, change its `approval_mode` to `"prompt"`; if not, add these two lines at the end. With that table in the file twice, Codex does not start. Then start a new session. Keep **Ask for approval** on: Codex then asks you each time, even when a request says not to ask. Codex does not ask you under **Approve for me**, where an automatic reviewer answers instead, or with full access, so check that setting wherever you use Codex, the ChatGPT desktop app included.

  ```toml
  [mcp_servers.saihm.tools.saihm_forget]
  approval_mode = "prompt"
  ```

  `saihm` is the server's name in that file. If yours has another name, or you have several, add the two lines for each, with its own name.

When nobody is there to answer, as in `claude -p` or `codex exec`, the erase does not run and the memory stays. The exception is Codex with **Approve for me** or full access, set in your `config.toml` or by `--approve-for-me` or `--dangerously-bypass-approvals-and-sandbox`: there, `codex exec` can run it.

## Questions and ideas

Questions, ideas or a skill you need? Email [ops@saihm.net](mailto:ops@saihm.net) with `[help]` at the front of the subject, or ask your agent to draft it. You can also [open an issue](https://github.com/SAIHM-Admin/saihm-workforce/issues) here.

## License

You may use every skill here in production. Each skill folder carries its own `LICENSE.txt` with the terms for that skill:

- **Apache License 2.0**: `saihm-assumption-audit`, `saihm-configure`, `saihm-decision-menus`, `saihm-enterprise`, `saihm-hostile-review` and `saihm-terse`.
- **Business Source License 1.1**: the other 65. Those marked **No** or **Optional** may be used in production with or without a SAIHM account, those marked **Yes** with a SAIHM account on any plan, the free plan included. On the change date stated in its license (or earlier, as that license provides), each becomes available under the Apache License, Version 2.0.

Copyright 2026 SAIHM, Inc.
