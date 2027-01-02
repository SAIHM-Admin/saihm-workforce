# Changelog

## 1.2.5 (2027-01-02)

- **Your agent finds more of what you saved:** in a chat of your own, most skills that use SAIHM now look through the free list of your memories first and open what fits, also when a memory uses other words than you do today.
- **It looks into your files before it asks:** with many skills, it also opens the tables and documents in the folder that may hold the answer.
- **Erasing by topic finds what belongs together:** ask it to forget the notes on a closed order, and its list can also name a memory that belongs to that order under another title, with the reason; what is still running stays out. You say yes to the list first, as always (saihm-erase-safely).
- **More that you can simply ask for:** the tokens in a log of your own app (saihm-token-report), and who did what in the review of an outage (saihm-incident-timeline).

## 1.2.4 (2027-01-01)

- **Your agent looks before it asks:** with most skills, it now looks in the folder first for the note, the list or the result that you name.
- **An order counts at once:** "Fix the README" or "Correct the newsletter" is carried out right away, and you see each change (saihm-keep-docs-true, saihm-assumption-audit). saihm-export-memories starts without a second question when your request already told it to go ahead.
- **saihm-anti-prompt-injection works in an editor, too:** where Claude Code runs inside VS Code or another editor, its closed reader now finds it.

## 1.2.3 (2027-01-01)

- **Ask for a log or a table by its name:** with "I want to paste app.log into a public ticket. Does anything in it have to stay here?" or "Review delivery.csv", your agent reads the file with everything hidden that its check recognizes as a key, a token or a password.

## 1.2.2 (2027-01-01)

- **A review costs less in a project to which you have just added skills:** your agent names the files of these skills, and new lock files, but doesn't read them.
- **Windows:** the README says what to type when PowerShell stops the install command.
- **The right skill, and none when none fits:** the line for your instruction file is clearer. If you have added the old one, ask your agent to replace it with the one in the README.

## 1.2.1 (2027-01-01)

- **Your agent needn't see your keys to work with your files:** in a review, a commit, a threat model, a check of your rules or of a text that you want to paste, it now gets new files and whole files with everything hidden that looks like a key, a token or a password, and can still tell you on which line it stands.
- **You decide about private mail:** without the closed reader, your agent asks again before it opens strangers' mail whose subject speaks of a code or a password (`saihm-anti-prompt-injection`).

## 1.2.0 (2027-01-01)

- **Ten more skills start by themselves when your request fits:** `saihm-set-up-new-machine`, `saihm-one-memory`, `saihm-connect-my-agents`, `saihm-export-memories`, `saihm-access-review`, `saihm-erasure-receipt`, `saihm-cross-agent-review`, `saihm-team-playbook`, `saihm-agent-mailbox` and `saihm-agent-role-cards`. You can still start each one by its name.
- **You choose how much your agent does by itself.** When `saihm-get-started` sets SAIHM up, it asks once: start skills and save by itself, ask before each save, or ask before both. Sharing, erasing, installing, publishing and changing settings always need your yes. To choose now, tell your agent: "SAIHM setup: ask me how much you may do by yourself."
- **Replies, offers and posts are more complete in their first version.** `saihm-fact-sheet` first collects what the reader asked and what you have approved about it, then writes once. What you add can be in the next text by itself, if you say yes to that.
- **Your approvals go on record,** also for steps outside code: a mailing, a payment, a deletion, a publication. `saihm-decision-log` saves what exactly you agreed to, for whom, how much and until when, and your agent compares it with that before the step. In Claude Code with SHM, the approval can also come up at the prompt.
- **Four review levels** in `saihm-hostile-review`, from one round to three independent reviewers. You can keep your own level for each kind of work.
- **All your SAIHM memories in one readable file:** `saihm-export-memories` lets SAIHM's own program write it, so no memory passes through the conversation.
- **Several memories go in one step,** with SAIHM 0.18.0 or later: `saihm-erase-safely` shows up to ten at a time and asks once for them.
- **A client with a SAIHM memory of its own keeps its key** and shares with you what the work needs: `saihm-keep-clients-apart`.
- **With SAIHM, your agent learns what counts for you:** `saihm-prove-it-works` remembers the check that would have shown a mistake, `saihm-weigh-options` the criteria that decide.
- **Your agent offers to save a promise as soon as you make it,** also one to somebody who is no client: `saihm-client-file`.
- **Searches in a large memory bring less text:** `saihm-find-past-work` begins with the rarest word.
- **A yes to a text shows you the whole text,** in the question itself: `saihm-decision-menus`.
- **Plans with a fixed last day are worked out backwards:** `saihm-plan-and-track`, and `saihm-hostile-review` checks it.
- **Your sub-agents can use SAIHM themselves,** with rules of their own: `saihm-subagent-brief`.

## 1.1.1 (2027-01-01)

- **Updating SAIHM is simpler.** `saihm-configure` tells you whether a restart is enough, or whether a version number in your settings holds the update back.
- **`saihm-anti-prompt-injection` says where a stranger's text goes:** to the maker of your AI app, or to the provider that you have set.
- **Moving to a new computer:** `saihm-set-up-new-machine` tells your SAIHM keys apart by their agent ID, without showing a secret.
- **Where others can read along,** `saihm-status-report` says why private things stay out of the update, and that you can ask for them in a private session.

## 1.1.0 (2026-12-30)

- **New: `saihm-anti-prompt-injection`.** It helps your agent answer mails, tickets and issues from strangers without obeying them. A closed reader, a second run of your AI app, turns the text into a short form, and your agent works from that. For a mailbox that Claude Code or Codex opens with a tool, your agent can put the reader in between, after your yes.
- **With SAIHM memory installed, the right skill starts more often.** Every description now names the order: first the skill, then the memory.
- **At `sharing=0`, no other SAIHM identity can read your memories.** Give your key only to people who may read them.
- **A place for questions and wishes:** write to ops@saihm.net, or open an issue.
- **The push check gives each settings file back as it was,** also when you use Claude Code with two profiles. If you have the check switched on, ask your agent to switch it on once more after the update.

## 1.0.5 (2026-12-28)

- **`saihm-keep-clients-apart` starts by itself in a client's folder.** The line that it writes into the folder's instruction file now also tells your agent to load the skill before its first reply, to open and tell nothing about another client there, and to save and look up nothing in the memory while another client's identity is active. A line that you have already still names the identity. To add the rest, tell your agent in that folder: "Use saihm-keep-clients-apart and add the rest to this folder's SAIHM line."
- **Its setup says who an identity is for:** one person, or a few who may all read, change and erase everything in it.

## 1.0.4 (2026-12-28)

- **Each skill says why it is read first.** Its checks come before any other step.
- **A new team playbook waits for your yes.** When the owner of your team's playbook has changed it, your agent tells you what is in it and follows it after you agree. To get this, ask your agent to write the team's text in your instruction file anew, with `saihm-team-playbook`.
- **New schedules in Codex leave your SAIHM memories as they are.** With `saihm-watch-a-topic`, each check writes a report of its own and marks what is new. When you read the reports together, your agent offers to bring the watch up to date. A schedule that you have already keeps its settings until you replace it.
- **`saihm-terse` reports at the end.** The report names all that was changed, what failed, and what differs from what you asked for.

## 1.0.3 (2026-12-28)

To bring the skills you have to this version, run `npx -y skills update --source SAIHM-Admin/saihm-workforce -p` in the folder of your project, or with `-g` in place of `-p` if you added them for every project.

- **Skills keep to your task.** A skill names SAIHM memory when you want something in other tools or on another computer too, and no longer by itself.
- **Nothing gets installed along the way.** When a step needs another skill, your agent asks about the installation separately. A yes to the step is no yes to an installation.
- **Plain words on what a skill can do.** It guides your agent, but it is no lock. The skills now say so when you rely on one.
- **You decide what runs without you.** In Codex, a scheduled check of `saihm-watch-a-topic` saves by itself only when you allow that. The skill now says so first.
- **Secrets stay out of saved review notes.** `saihm-review-memory` writes what kind of secret it was in its place.

## 1.0.2 (2026-12-27)

To bring the skills you have to this version, run `npx -y skills update --source SAIHM-Admin/saihm-workforce -p` in the folder of your project, or with `-g` in place of `-p` if you added them for every project. It no longer asks a question.

- **Skills start when you speak normally.** The descriptions of sixty skills now use the words that people say, such as "push my branch", "did we do this before?" or "CLAUDE.md is too long". They are shorter, too, so more of them fit into the list that your agent reads. In Codex, this needs one line in your `AGENTS.md`: the README shows it.
- **Hand something to anybody's AI agent.** `saihm-pass-work-on` writes the message for the other person. It now also works for somebody who has never heard of SAIHM: their agent explains it, asks before it installs anything, and gives back a number that the two of you compare.
- **The push check is harder to get past.** In Claude Code on macOS and Linux, a push is now also stopped when the check itself hangs or breaks off. `status` names the settings file that switches every hook off, and the first line of an answer counts what was found apart from what was checked. If you have the check switched on, ask your agent to switch it on once more after the update.
- **The push check knows more keys.** About two hundred more kinds count by their first signs, also where no word such as "key" stands beside them. Passwords without a digit are found too, such as the app passwords with which an app sends mail through Gmail. Files that Windows PowerShell writes (UTF-16) are read, and what may be public no longer counts as a secret: the address of a wallet, the anon key of Supabase, public keys such as those of Stripe and PostHog, and the address of a Sentry project.
- **Private files stay private.** A file such as `.env` is not shown to your agent either when a later commit gives it another name, and a secret that the check finds stays hidden in the changes that it shows, also when its name stands in the line above. With a Node.js older than 24, the scripts say in one sentence what they need.
- **Pictures that are not committed yet** are named when your agent looks at your changes. Their bytes no longer fill the conversation.
- **Saving tokens:** `saihm-save-tokens` now says first when it pays off: in work that is long, comes back or is split among helpers. `saihm-trim-command-output` writes a file only where a quiet flag is not enough.
- **Answers come first.** `saihm-client-file` shows the brief at once. `saihm-meeting-decisions` ends its list with one question: is this right, and shall I save it? `saihm-learn-from-corrections` says which of your apps and computers don't know a new rule yet.
- **One SAIHM memory for all your clients** now works with `saihm-client-file`: it asks once for each client and keeps each under its own name. Two clients with similar names stay two. A client that has to be kept apart gets a memory of its own with `saihm-keep-clients-apart`, as before.
- **`saihm-vet-dependencies` reads a copied script before it runs** and says in plain words what it changes, deletes, sends and downloads.
- **When somebody leaves a team,** `saihm-enterprise`, `saihm-access-review` and `saihm-team-playbook` name the steps in their order: who ends which share, and what to save first.
- **A better place for a client's key on Windows:** the setup of `saihm-keep-clients-apart` now names a folder inside your own user folder, which Windows keeps apart from the other users of the computer.
- **Small lessons from our own work**, one sentence each: a checkpoint names what a restart of the computer would lose (`saihm-continue-anywhere`), a message says by when it needs an answer (`saihm-agent-mailbox`), a plan starts with what is there already (`saihm-plan-and-track`), helpers get a limit in calls or minutes (`saihm-subagent-brief`), a proof looks at the real thing, and what can run only once is tried before, command by command (`saihm-prove-it-works`), a way past a limit is never a small finding (`saihm-hostile-review`), and after two failed repairs of the same part, your agent tries a solution of another kind (`saihm-debug-trail`).
- **Smaller corrections:** before your agent goes on with a plan or a checkpoint, it also looks into the decision files of your project (`saihm-plan-and-track`, `saihm-continue-anywhere`). A question that you skipped is asked again when you had kept the choice for yourself (`saihm-decision-menus`). Before an old computer goes, hidden keys and those in subfolders are listed too (`saihm-set-up-new-machine`). Each command that a skill suggests now works with that skill alone.
- The README begins with other skills: those that look at what goes out and what comes in. It also advises to begin with a few skills: an agent finds the right one more easily.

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
