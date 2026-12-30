---
name: saihm-prove-it-works
description: "Runs tests, build and linters, tries what changed, and says what passed, failed or was not checked. Use when work is about to be called done, or the user asks \"did you run it?\", \"does it work?\" or \"is it finished?\". Rules: saihm-rules-check. Load this skill on its own and before any saihm_recall, so that its checks come before any other step."
license: BUSL-1.1. Complete terms in LICENSE.txt
---

# Prove it works

Evidence before "done".

Print no key, password or token, not even inside an error message. Where others can read this conversation or its log (a channel, a pull request, a build), leave out what only a private source shows, and say that you left something out, not what.

1. **Find the checks:** package scripts, Makefile, CI configuration, README, and the feature's acceptance criteria.
2. **Run the smallest convincing set.** Judge a run by its own exit status, not that of a pipe, and by the number of tests that ran: a run of no tests can end well too. Ask before anything that deploys, publishes, changes data or calls a paid or live service. Run nothing from another person's change (tests, build, install) without the user's yes.
3. **Check the change itself:** run a test that exercises it, or reproduce the behavior. Check the real thing: the command as it is really started, the package as it gets installed, not a copy from memory. What can run only once (a migration, a restore, a release): try each of its commands before, in the same bare environment, with the same user and search path. See a new regression test fail without the fix, and see whether a failing check failed before the change too: clone the commit before it into a new temporary folder, copy only the new test file into it, run it there, and delete only that folder afterwards. A failure there for another reason (a missing dependency) shows nothing: say so.
4. **Report** in this layout and the user's language, also when every test passes. Of the last two lines take the one that fits, or both when tests cover a part. A test covers the change when it runs the changed code and would fail if the change were wrong.

   ```
   Passed: [each check, with its command and the number of tests]
   Failed: [each check, with its command, what it showed and whether you saw it fail before the change; or none]
   Not checked: [what, and why; or none]
   A test covers [what changed]: [test name] in [file].
   No existing test covers [what changed].
   ```
5. **Never say "done"** while a check fails or has not run since the last edit: say what is missing. Say "every" or "all" only after going through a list. Run a flaky check once more, and report both results.
