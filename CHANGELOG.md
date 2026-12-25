# Changelog

## 1.0.1 (2026-12-25)

To bring the skills you have to this version, run `npx -y skills update --source SAIHM-Admin/saihm-workforce` in the folder of your project, or with `-g` at the end if you added them for every project. It adds no new skill: the README shows how to add one.

### New

- **Your agent looks things up without being told.** Mention something from before ("the way we decided last week", "what Tom wanted"), and `saihm-find-past-work` finds it: by a word, a name or a time.
- **Lessons turn up before the step where they help**, such as a push, a release or a migration. `saihm-what-worked` also gathers what your agents have already learned, and with one line in your instruction file it saves new lessons without asking you each time.
- **A team learns together.** `saihm-team-playbook` brings together what the agents of all members have learned. Once a week, each member sees what would go to the team, and says yes to all of it at once.
- **Your other agents join in.** The new skill `saihm-connect-my-agents` connects them one by one: your other AI apps and computers use the same memory; an agent that runs by itself or belongs to a colleague gets one of its own, and you share single memories with it.
- **One memory in several places.** With the new skill `saihm-one-memory`, your agent knows on one computer what you decided, changed or began on another.
- **A push check that runs by itself.** Switch it on once with `saihm-keep-secrets-out`, and a push in which it finds a secret is stopped before it leaves, even when your agent does not think of the skill: in Claude Code and Codex, or in one repository for every app and the terminal.

An update renews the skills that you have. The two new ones come with this command:

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-connect-my-agents saihm-one-memory -a claude-code codex -y
```

### Installing and updating

- The install commands start with `npx -y`, so npx no longer asks whether it may download the installer.
- The README shows how to update and how to remove a skill. It also says that a new skill is there for Cursor and Gemini CLI too, although the installer's screen names only Codex and Claude Code.
- The line that makes your agent look for a fitting skill goes into `GEMINI.md` for Gemini CLI and into `AGENTS.md` for Cursor. The README, `saihm-get-started`, `saihm-configure` and `saihm-learn-from-corrections` now name the file of each tool, and `saihm-rules-check`, `saihm-lean-instructions` and `saihm-collect-tool-memories` read `GEMINI.md` too.
- `saihm-get-started`: without a GitHub account, you start free with a Microsoft or Google account.
- The small scripts that some skills bring need Node.js 24 or later, as SAIHM itself does. With an older one they check nothing.

### Clearer answers

- `saihm-keep-secrets-out` finds more: keys under many more names, such as `PAYMENT_KEY` or `mapKey`, and passwords that people choose themselves, in settings, code, commands, tables and the sentences of your notes. Made-up values from tests and manuals stop you less often.
- It also reads larger files before a push: up to 50 MB, where it was 5.
- The same skill also tells you when a secret that it found stands in the conversation, and that a real one should be changed.
- `saihm-hostile-review` ends with the question whether to make the changes as long as anything is left to fix.
- `saihm-erase-safely` puts its question for one memory in the singular, says "encryption key" where it means the key of a memory, and tells you in the words of `saihm-pass-work-on` which share has ended.
- `saihm-status-report` takes several mail addresses for the work of one person.
- Skills that bring no script for file versions note the commit right away, and no longer look for one.
- The README names the setting with which Claude Code shows the descriptions of all these skills.
- The line on how to add SAIHM memory comes at most once a session, and not where a step was stopped.
- With SAIHM 0.17.0, your agent also looks at the free list of first lines when a search finds nothing, and an edit names the version that it starts from. SAIHM 0.16.0 works as before.

## 1.0.0 (2026-12-22)

The first release of SAIHM Workforce: 68 skills in nine categories. SAIHM adds memory across sessions, tools and machines, and 50 of the skills also work before you add it. Six are new versions of the skills in `SAIHM-Admin/saihm-skills`, under the same names.

### New in the six skills

To replace the versions you have, run this where you installed them: in the same project, or with `-g` at the end if you used it then. Otherwise the old ones stay, and your agent may go on using them.

```
npx -y skills add SAIHM-Admin/saihm-workforce --skill saihm-assumption-audit saihm-configure saihm-decision-menus saihm-enterprise saihm-hostile-review saihm-terse -a claude-code codex -y
```

- `saihm-assumption-audit` also checks the claims in a document you name. It marks each claim verified, contradicted or unsourced, with a quote from the source, and proposes the exact new text for a mistake.
- `saihm-configure` offers to save a lasting preference when you state one, shows what is saved when you ask, gives you one line that loads your profile in Claude Code, Codex and Gemini CLI, and updates SAIHM and SHM with you.
- `saihm-decision-menus` asks one question per decision, each with its own recommendation. Where there is no menu to click, you answer with a short code such as `1a 2b`.
- `saihm-enterprise` explains sharing and erasure, shows what is set up, and passes what you pick to the new `saihm-pass-work-on`, `saihm-access-review`, `saihm-erase-safely` and `saihm-erasure-receipt`, so add them too.
- `saihm-hostile-review` also loads when you ask to review code for bugs. Such a review takes one round; a release still gets rounds until three in a row are clean. Each finding comes with its evidence and the exact fix, and when you asked only for a review, it edits nothing before your yes.
- `saihm-terse` keeps what your own instructions ask for, such as a status line after each step.

In the README, `saihm-decision-menus`, `saihm-hostile-review` and `saihm-terse` are marked **Optional**: they use SAIHM memory when you have it, and work on their own as before.

### New skills, category by category

- **Save tokens**: read narrowly and reuse what is known (`saihm-save-tokens`), keep long command output out of the context (`saihm-trim-command-output`), brief sub-agents tightly (`saihm-subagent-brief`), map a codebase once (`saihm-map-the-codebase`), trim instruction files (`saihm-lean-instructions`), keep only the skills and servers you need (`saihm-right-size-toolkit`), and see where the tokens went (`saihm-token-report`).
- **Pick up where you left off**: continue in another session, tool or machine (`saihm-continue-anywhere`), find earlier findings and decisions (`saihm-find-past-work`), brief a new agent or teammate (`saihm-project-briefing`), keep a work journal (`saihm-work-journal`), read what others shared with you (`saihm-shared-with-me`), run saved prompts by name (`saihm-prompt-library`), and set up a new machine (`saihm-set-up-new-machine`).
- **Research and learn**: reuse research instead of repeating it (`saihm-research-once`), answer questions about a long document from its digest (`saihm-digest-documents`), see what changed on a topic (`saihm-watch-a-topic`), and count customer feedback by theme (`saihm-customer-feedback-log`).
- **Check before you ship**: check work against your rules (`saihm-rules-check`), remember review verdicts (`saihm-review-memory`), show evidence that work is done (`saihm-prove-it-works`), keep secrets out of what you save, share or send (`saihm-keep-secrets-out`), get an independent review from another agent (`saihm-cross-agent-review`), vet dependencies (`saihm-vet-dependencies`), and keep a threat model (`saihm-threat-model`).
- **Explain your work**: write commit messages, pull request descriptions and release notes (`saihm-explain-the-change`), record who wrote what (`saihm-who-wrote-what`), report status (`saihm-status-report`), keep docs true to the code (`saihm-keep-docs-true`), check drafts against approved facts (`saihm-fact-sheet`), and write in your voice (`saihm-my-writing-voice`).
- **Decide and remember why**: record decisions with their reasons (`saihm-decision-log`), clear up goals before building (`saihm-ask-once`), bring lessons up before similar work (`saihm-what-worked`), turn corrections into rules (`saihm-learn-from-corrections`), compare options with evidence (`saihm-weigh-options`), watch risks (`saihm-risk-watch`), and turn meeting notes into decisions and actions (`saihm-meeting-decisions`).
- **Build and fix**: debug one hypothesis at a time (`saihm-debug-trail`), plan and track long work (`saihm-plan-and-track`), find structural improvements (`saihm-architecture-health`), sort issues with the help of past answers (`saihm-triage-with-history`), record what your data means (`saihm-know-your-data`), keep UI work consistent (`saihm-keep-design-consistent`), keep a glossary (`saihm-shared-vocabulary`), build test-first (`saihm-test-first`), answer a question with a small prototype (`saihm-prototype-to-learn`), and keep an incident timeline (`saihm-incident-timeline`).
- **Work with clients and teams**: keep each client's memory apart (`saihm-keep-clients-apart`), erase chosen memories with a recorded result (`saihm-erase-safely`) and a receipt (`saihm-erasure-receipt`), hand work to another person's or agent's identity (`saihm-pass-work-on`), review what you have shared (`saihm-access-review`), keep a file per client (`saihm-client-file`), share a team playbook (`saihm-team-playbook`), and write role cards for your agents (`saihm-agent-role-cards`).
- **Set up SAIHM**: start free (`saihm-get-started`), bring in what your tools already remember (`saihm-collect-tool-memories`), find duplicates and stale items in your memories (`saihm-memory-checkup`), add memory to your own agents and apps (`saihm-build-agents-with-memory`), let agents exchange messages (`saihm-agent-mailbox`), and export memories to files (`saihm-export-memories`).

### Your Markdown notes and SHM

- `saihm-find-past-work` also looks in your Markdown notes (in the repository, in a folder you name and, in Claude Code, in the project's memory folder) and in the project's history.
- `saihm-find-past-work`, `saihm-debug-trail` and `saihm-research-once` can also search with SHM's `shm_recall` tool, where you have added it. SHM finds your Markdown notes by meaning.
- `saihm-keep-clients-apart` gives each client an SHM home of its own, keeps a list of clients out of the notes SHM searches, and says what a close-out leaves on your machine. `saihm-get-started` and `saihm-enterprise` say what SHM does. `saihm-build-agents-with-memory` shows how to use its library in your own code.

### Setup and erasure

- Some skills bring small scripts that answer questions about your git repository the same way every time, such as what a push would send. They need git and Node.js 18 or later.
- The skills' memory steps need SAIHM 0.16.0 or later. A skill that finds an older one says so and offers to update it with you.
- `saihm-get-started` offers to run the setup commands it can for you, each on your yes.
- Before an old machine is wiped, `saihm-set-up-new-machine` goes through every SAIHM key on it with you.
- `saihm-erase-safely` can also take one part out of a memory and keep the rest. It offers to look for the same text in other memories, such as a summary that SHM built. `saihm-keep-secrets-out` hands a memory that holds a secret to it.
- `saihm-erase-safely` asks you again before it goes on with an erase that was interrupted. An erasure receipt gives its label and reason in general words, never in words of the erased memories.
