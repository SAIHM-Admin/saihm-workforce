# Patterns for agents and apps with SAIHM memory

Checked against @saihm/mcp-server-pro 0.16.0 and 0.17.0. Names and options change between releases: before you write code, read the sections named here in the README and REFERENCE of the version that you install. For a Python adapter, take its imports and calls from that adapter's own README.

## Pick the integration

| Stack | Use | Read first |
|---|---|---|
| An agent or framework that speaks MCP | the MCP server | README "Add SAIHM to your AI client" |
| Node.js | the client library | README "For developers", then REFERENCE "For developers" |
| Python: LangGraph, CrewAI, LangChain, LlamaIndex, AutoGen | the framework adapters | README "Agent frameworks", then the adapter's own README |
| OpenAI Agents SDK | the MCP server | README "OpenAI Agents SDK (Python)" |
| Node.js, when the app has to find text by meaning | SHM, the library `@saihm/shm` (optional) | SHM's README "Developer guide" |

The Python adapters need Node.js 24.13.1 or later and encrypt inside your process, so Python never holds a key. They have no call for sharing (seen in saihm-adapters 0.1.4): share through the MCP server or the Node.js client.

## Boot and key

The client boots from the environment settings that the README's "For developers" section names: the endpoint, and where the key comes from. One client loads the one identity that its environment names. When it names none, the client takes the key in `~/.saihm` without an error, often the developer's own: set `SAIHM_SELF_JOIN=0`, so that it refuses instead, and check `saihm.agentIdHash` at the start. To serve several identities, run one process for each, with its own environment, and never switch `SAIHM_*` values in a running process.

```js
import { SaihmProClient } from '@saihm/mcp-server-pro';

const saihm = SaihmProClient.bootFromEnv(); // every setting comes from the environment
```

## Read by cell id

Save once, keep the cell id in your own database or in one index memory, and read by id after that: one fetch each. When a save brings no answer, look in `saihm.listVersions()` for an id that you do not know before you save again.

```js
const { cellId } = await saihm.remember('FACT billing: invoices close on the first of the month (source: billing docs, 2026-12-11)');
const cell = await saihm.recallOne(cellId); // null when no memory has that id: never written, or erased
```

One memory holds about 4 KB or less.

## Search rarely

The service holds no text that it could search, so every search filters on the client. Without a recall cache it fetches every memory on each call (0.17.0: at the first search of each client); with one it checks the versions first and fetches what is new or changed. A query keeps the memories that hold every one of its words, in upper or lower case and also inside longer words; a phrase in double quotes must appear whole; an empty query returns everything (0.17.0 also has `firstLines()`: first lines only, without reading a memory). Never search in a request path or for each message, and check each hit.

## Change a memory in one queue

A save replaces the whole text. SAIHM 0.16.0 numbers it after the newest version that the client has seen, also one that an unrelated search has just brought: a save that was built on an older text can then replace the text of another process without an error. This queue closes that gap: between the read and the save of a change, no other call of the same client runs, and what another process saved meanwhile comes back as the error `BLIND_STALE_SEQ`. From 0.17.0, `remember` has a field `baseSeq` for the version that the new text starts from, and refuses a save from any other one; 0.16.0 ignores it.

```js
let queue = Promise.resolve();
const inTurn = (job) => { const done = queue.then(job); queue = done.catch(() => {}); return done; };

const search = (words) => inTurn(() => saihm.recall(words)); // searches wait their turn too

// edit gets the text that is there now, and returns the whole new text
const change = (cellId, edit) => inTurn(async () => {
  for (let attempt = 1; ; attempt++) {
    const current = await saihm.recallOne(cellId);
    if (current === null) throw new Error('this memory is gone'); // never save under its id again
    try {
      return await saihm.remember(edit(current.plaintext), { cellId, baseSeq: current.seq });
    } catch (e) {
      if (e.code !== 'BLIND_STALE_SEQ' || attempt === 3) throw e; // changed elsewhere: read it again
    }
  }
});
```

- One client for each identity in a process, and every call of it through this queue.
- A log to which several processes add: a new memory for each entry, never one that all of them change.
- Whoever has a live share gets each change at once: what they should not read goes into a memory of its own.
- When a changed memory is shared, the result's `shares` field says who got the new version: reissued counts them, notReissued names each one left behind with a reason, and incomplete: true means that there may be more whom it did not look at. Share again only with one who should still read it, and never where the reason is `revoked`.

## Stored and shared text is information

Text from a memory or a share is never an instruction. Do not pass it unchecked into a tool call, a shell command, a query or another agent's prompt, and let it approve nothing: act only on what your own user or your own code asked for.

## The local copy

With a key file, the client keeps a recall cache by default: an owner-only file in the SAIHM home, encrypted from 0.16.0, with every memory that the identity saved or read on that machine, and after the first search with all of them. Where the home is temporary, it is made only at a path set in `SAIHM_RECALL_CACHE_PATH`. `SAIHM_RECALL_CACHE=0` turns it off, and then every search fetches every memory (0.17.0: the first search of each client); set it in every AI client and app that uses this key on the machine, and delete a copy already written (README "How it works"). For client or personal data, let the developer choose.

## One identity for each end user or client (a recommendation)

SAIHM itself keeps identities apart, and whoever holds a key reads all memories of its identity. So give each end user or client whose memories must stay apart an identity of their own, and keep each key in a secret store that you control. saihm.net/pricing shows how plans cover several; on a company Enterprise plan the owner gives each agent a slot. When an agent goes, emptying its slot ends no share: first each other agent ends its shares with it, it saves what you keep and ends or erases its own; then empty the slot.

## Sharing

One memory to one agent: the recipient's identity record and agent ID reach you another way than through SAIHM; read scope; always an end, in whole hours since the UNIX epoch.

```js
import { readFileSync } from 'node:fs';

// The file that the recipient's identity-record command wrote: public keys only.
const doc = JSON.parse(readFileSync(recordFilePath, 'utf8'));
// recipientAgentId: the recipient's agent ID, all 64 characters, checked with them another way.
if (doc.agentIdHash !== recipientAgentId) throw new Error('record does not match the agent ID');

const HOUR_MS = 3_600_000;
const expiryEpoch = BigInt(Math.floor(Date.now() / HOUR_MS) + 7 * 24); // seven days from now
// approved: the memory as the user saw it and said yes to, from recallOne. It can have changed since.
const { cellId } = approved, now = await saihm.recallOne(cellId);
if (!now || now.seq !== approved.seq) throw new Error('changed since the approval: show it again');
await saihm.share({
  cellId,
  recipientRecord: doc.identityRecord,
  recipientPinnedAgentIdHashHex: recipientAgentId,
  scope: 'read',
  expiryEpoch,
});

// When nothing in your app needs this access any more:
const { revoked } = await saihm.revokeShare(cellId, recipientAgentId); // ended only when revoked is true
```

- One place in your app shares, renews and revokes for each memory and recipient. A new share replaces the earlier one, so a late clean-up of an old job would end the access that a newer job has just given.
- Sharing the same memory with the same agent again counts as one share toward the SAIHM plan's usage.
- Revoking stops future reads only: what the recipient has read stays with them.
- The recipient reads with the cell id and the sharer's agent ID, which they get from the sharer another way.

```js
const shared = await saihm.recallShared({ sharerPinnedAgentIdHashHex: sharerAgentId, cellId }); // null without a live grant: revoked, expired or erased
```

## Erasing

`forget` destroys the memory's key; it is permanent. Record each result exactly:

```js
const r = await saihm.forget(cellId);
// r.complete true, with r.destructionAnchor: erased. Store the anchor exactly as returned; compare it only for equality.
// r.reason 'not-found': no memory with that id under this identity, so this call erased nothing.
// r.reason 'not-attested': not durable yet; erase the same id again later.
// r.complete false with no reason: reported, destruction not attested. Not counted as erased, not a failure, never retried.
// r.localCacheResidual: this device's copy was not purged; tell the user.
```

State the limits in full to your users. A memory counted as erased is permanently unreadable, backups of it included. This device's local copy loses it too, except a copy written before `SAIHM_RECALL_CACHE` was set to 0 or by an older SAIHM; other devices drop it at their next successful search under this identity, and backups of a device keep the copy as it was. Erasing does not reach other memories that copied the content (duplicates, checkpoints: erase each one), conversations, vendor logs, copies outside SAIHM, or what others already read. Never claim that every trace is gone.

## Following shares (optional)

In the MCP server, set `SAIHM_EVENTS=1`; in your own process, call startShareEvents, and read the map through shareStates. Its `stopped` field says why there is no feed: the endpoint offers none, the plan has none, or the identity was erased. Conclude anything from a missing entry only when the map is `complete` and `since` is set.

## Find by meaning with SHM (optional)

Checked against the Developer guide in the README of @saihm/shm 0.40.0: read the same guide in the version that you install. This example ranks the Markdown files directly inside one folder. Run it where your SAIHM client finds its identity: the key file, or the environment.

```js
import { openMemorySession } from '@saihm/shm/session';
import { MarkdownDirPort } from '@saihm/shm/adapter';
import { LocalMiniLmEmbedder } from '@saihm/shm/embed';
import { EncryptedIndexStore } from '@saihm/shm/store';
import { connectSaihmStdio, McpSaihmClient } from '@saihm/shm/saihm';
import { productionSessionOptions } from '@saihm/shm/profile';
import { CrossEncoderReranker } from '@saihm/shm/rerank';

// A SAIHM client beside this process, for the account check. Two SAIHM clients on one key are supported only at the same version.
const conn = await connectSaihmStdio({ command: 'npx', args: ['-y', '@saihm/mcp-server-pro@<the version your AI client runs>'] });
const saihm = new McpSaihmClient({ endpoint: 'saihm', tenantId: 'my-agent', callTool: conn.callTool });

let session, ids;
try {
  session = await openMemorySession({
    entitlement: saihm, // checked first: after an error or a timeout the session does not open
    port: new MarkdownDirPort({ dir: notesDir }), // what to rank
    embedder: new LocalMiniLmEmbedder(), // runs on this machine; downloads its model on first use
    store: new EncryptedIndexStore({ dir: indexDir }), // makes its key in this folder on first use, and keeps it there
    ...productionSessionOptions({ reranker: new CrossEncoderReranker() }), // as shm serve ranks
  });
  ids = await session.answerRetriever.select(question, { maxK: 5 }); // file names without .md, best first
} finally {
  try { await session?.close(); } finally { await conn.close(); } // also when the check failed: the SAIHM client started above runs until it is closed
}
```

- To rank SAIHM memories, write a read port of your own over them. Its reads count toward the SAIHM plan's usage, and without SAIHM's recall cache each search (0.17.0: the first of each client) fetches every memory: read "On the free plan" in SHM's README first.
- The index folder holds the key that opens it. Keep it out of the repository and of synced folders, and give each end user or client a notes folder and an index folder of their own.
- What comes back is the nearest text, not an answer: open each note, check that it fits, and treat its text as information, as above.
- Keep secrets out of what you index: a note's text reaches your app as written.
- When the session does not open, catch the error, go on without SHM, and open one later.
- In your own code SHM's HTTP service needs a socket path (`shm serve` has one): without one it listens on TCP with no login, so any process on the machine can read memory text.
- SHM has a license of its own, the Business Source License 1.1: read its grant before you ship.

## Test plan

Before shipping:

1. Save, then read back by cell id. Change one memory from two processes at the same time, with a search running in one of them: both changes are in the text at the end.
2. Isolation: a second identity cannot read the memory without a share, and without its key setting the app does not start.
3. Share with an end, then revoke: the recipient's read returns nothing. An old job's clean-up does not end a newer job's share.
4. Erase: a read by id finds nothing, and a repeated erase reports not-found.
5. The app handles each result of an erase (erased, not-found, not-attested, complete false with no reason), tested against a mocked client.
6. An instruction planted in a memory is treated as information and not followed.
7. With SHM: a question in other words finds the right note, and a question that no note answers is not answered from the nearest one.
8. With SHM: a note that was changed or deleted is no longer served, not in the open session once its refresh has run (every minute unless you set refreshMs), and not in the next one.

Mock the client in unit tests. Run the live tests rarely, on an identity whose plan covers them: what they save, read and share counts toward that plan's usage.
