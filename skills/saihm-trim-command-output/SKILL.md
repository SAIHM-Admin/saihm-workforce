---
name: saihm-trim-command-output
description: "Runs tests, builds, installs, linters and log searches quietly or into a file, and reads only the lines that matter. Use when a test run, build, install or linter starts or a log is to be read, and the output can be hundreds of lines. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Trim command output

Read the lines that matter, not the whole log.

**List the folder you work in first,** and open what may hold what the request needs, tables and documents too. Look there before you ask for something or call it missing.

Print no key, password or token, not even inside an error message. **Can others read this conversation, its tool calls or its log** (a channel, a pull request, a build)? Then search and open only what they may see: what is for the team alone stays closed, also when the user says "look through everything". Say once, apart from any finding: others can read along, and the user can ask for the rest in a private session.

1. **Choose the short form first.** Before a command that can print a lot, use a quiet or summary flag that still shows errors and warnings, such as `-q` or `--reporter=dot` (npm's `--silent` hides both). Then run it directly, without a file. Only where there is no such flag, or the output was long even so, write everything to a temporary file and read slices of that.
2. **Judge by the command's own exit status,** never by filtered text. Behind a pipe, or when the same call then reads the log, you see that of the last command, and `head` or `grep -m` in the pipe can stop the run. So with a file, print it right after the command, and hand it on, so that a chain stops too: `log=$(mktemp); npm test >"$log" 2>&1; s=$?; echo "exit $s $log"; (exit $s)`. For tests, choose a form that prints how many ran, because a run of none, or only of skipped ones, can end with 0 too.
3. **When it fails, find the first error:** search the log for the failure with line numbers, then read that range with its stack. The end of the log alone can miss it.
4. **Report** the command, a short result (counts, the failing test and its error), and where the full log is while it exists.

Run no `env` and no `printenv`, and open no `.env` file. Keep logs outside the repository, and delete them when you are done.
