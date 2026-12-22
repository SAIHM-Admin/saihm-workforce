# The log of shares

SAIHM cannot list what an identity has shared, so this log is the only list. A review, a change of a shared memory and the end of a share all rest on it. Only saihm-pass-work-on writes it, with the lines that `shares.mjs` prints, never by hand.

One record for each identity, first line `SHARES <first 8 characters of the agent ID>:`, with more parts as the conventions say. Below that line, and the one on when it was saved, stand the three kinds of lines shown here and nothing else: `shares.mjs state` gives no answer when it meets a line that it cannot read. It takes the text of all parts on stdin, in their order. New lines go to the end of the last part. No line is changed or taken out later.

- `<date> SHARE #<attempt id> <cell id> to <name> (<full agent ID>) scope read expires <expiryEpoch> (<date, hour, time zone>) purpose: <what for> via <skill>`
  Saved before the call, so that no share can be missing here. From then on this person counts as able to read.
- `<date> NOT MADE #<attempt id>: <SAIHM's answer>`
  Saved after a refusal; the script takes the attempt id without `#`. It takes back that one attempt, and an earlier share of the same memory holds again.
- `<date> REVOKE <cell id> from <full agent ID> revoked=<true or false>`
  Saved after the call: `true` only when SAIHM answered revoked=true, `false` for every other answer and for none. After `false` the person still counts as able to read.

SAIHM keeps one share for each memory and person: a new one replaces the one before.

When SAIHM did not answer a share (a time-out, `network`, `bad_gateway`, `upstream_unavailable`), it may have been made. Leave the line. Of several SHARE lines for one memory and person the latest end counts, until a REVOKE line with `true` stands below them.

The purpose is a few general words. No text from the memory, no secret and nothing about a client stands in the log.
