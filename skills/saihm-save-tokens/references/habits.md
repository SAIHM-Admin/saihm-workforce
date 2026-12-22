# Token habits by host

The user types these commands; suggest each at the right moment. Commands change between versions, so if one is missing, check the host's own help.

## Claude Code

- **See usage:** `/usage` shows the session's tokens, prompt-cache hits and, on subscription plans, what counts against the limits (by skill, subagent, plugin and MCP server). `/context` shows what fills the context window.
- **Clear between unrelated tasks:** `/clear` starts a new conversation; the old one stays in `/resume`.
- **Compact at a natural break, not mid-task:** `/compact <what to keep>`. To drop a path you are abandoning, `/rewind` to an earlier turn instead.
- **Keep the prompt cache:** switching the model, changing the effort level (on many models) or turning on fast mode makes the next request re-read the conversation without the cache; with tool search off, so can connecting or removing an MCP server (or a plugin that provides one) and denying a whole tool. Make these changes between tasks. Editing files or CLAUDE.md, invoking skills and changing the permission mode keep the cache.
- **Effort and model:** `/effort <level>` and `/model`. A subagent doing simple work can run on a smaller model.
- **Plan before big changes:** `/plan <task>`.
- **Delegate verbose work** (test runs, log processing, documentation fetches) to a subagent, so only its summary comes back.

## Codex

- **See usage:** `/status` shows the session's configuration, token usage and remaining context; `/usage` shows account token usage.
- **Clear between unrelated tasks:** `/new` starts a new chat in the same session; `/clear` also clears the terminal.
- **Compact after long runs:** `/compact`.
- **Effort and model:** `/model`, for example `/model --reasoning=high`.
- **Plan before big changes:** `/plan`.

## Other hosts

Use the host's own usage meter and context commands. If it has none, estimate from what you read and say that it is an estimate.
