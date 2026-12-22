---
name: saihm-keep-secrets-out
description: "Checks pushes, commits, pull requests, shared memories and outgoing text for secrets, keys, personal data and client material, and redacts them or stops. Use before each git push (a branch, a tag, a release, at the end of a task too), commit and pull request, before saving or sharing a memory or sending text to another tool, and when a secret may have leaked, even into a memory. Load this skill with no other call beside it: it says what to call first."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Keep secrets out

Look at what is about to leave, say what you found and did not check, and stop what should stay.

Read [references/memory-conventions.md](references/memory-conventions.md) first, unless you still see its text in this conversation: its rules hold for every step below.

1. **A commit, a push or a pull request:** run `outgoing.mjs` right before it, as your first look at the changes.
   - `--staged` before a commit, when everything for it is staged;
   - `--push <remote> <branch or tag>...` before a push;
   - `--pr <remote> <base>` before a pull request, whose title and text you read yourself.

   Show the user every FOUND line, a secret: stop, and go to step 4. Ask about every ASK line (data, a dump, a log, an archive, or what comes back: a file or a message that the server had before and has no more): does it belong there? Name what was not checked. At `no push yet` the branch here and the one on the server have gone apart: show the commits and files that it lists, ask which of its three ways is meant, take only that one, on the user's yes, and ask the program again. A merge brings back what was taken out on purpose; a replacement takes the listed commits off the server, and everybody else on the branch has to know. Open and print none of these files.

   Scripts run from the project's folder as `node <this skill's folder>/scripts/<name>.mjs`; do not open them, `help` lists their questions. They write nothing but what `git fetch` stores in `.git` when they ask a server. NOT CHECKED in the first line means that there is no answer: say why. When a script cannot run, say so, and offer to set up Node.js where it is missing; plain git may show something then, but nothing counts as checked.

   In a sandbox, `--push` and `--pr` need the user's yes to run outside it.
2. **Private facts** pass that check. Read what `changes.mjs` shows, secrets hidden: `--staged --patch` for a commit, `--push <remote> <branch or tag> --patch` for a push, `--pr <remote> <base> --each --patch` for a pull request (every commit goes out, with its message). Do first what an answer asks for (`go on`, `ask again with ...`). Look for personal data (addresses, phone and account numbers), a client's name or material, and what is not announced yet. When nothing is left to settle and the user asked for it, commit only what is staged, or push only with the command that `outgoing.mjs` printed.
3. **Text, files and memories** about to be saved, shared, pasted or sent: read them for the same, and for keys, tokens, passwords, connection strings and long random strings. A file made for secrets (`.env`, `.npmrc`, `*.tfvars`, a key or credentials file, but not an example such as `.env.example`) is a hit by its name: do not open it.
4. **A hit:** say where it stands and what kind it is, and show none of its characters. Put a reference in its place, such as "the key in the team's secret store", or stop and ask. A key in a test or an example counts until the user says that it is not real. A clean copy leaves the original as it is: say where that is. What stands in a commit goes out even when a later one removes it: offer to make the commits again without it.
5. **Out already** (pushed, sent, pasted, or saved in a memory): say first that the secret has to be changed where it is used, since nothing else undoes a leak. A SAIHM memory that holds it goes to saihm-erase-safely (conventions 17), by its cell id or by a word that stands beside the secret, such as the key's name; leave it unread. Erase nothing here, even when that skill is missing.
6. **Reply** with the findings, what was not checked, and the cleaned text. "Nothing found" is the most that a check can say: never call something safe. For more, offer a scanner such as gitleaks.
