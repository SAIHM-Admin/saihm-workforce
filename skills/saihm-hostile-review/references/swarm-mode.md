# Swarm mode

Several agents review together, one of them the lead.

- The lead freezes the target and gives every agent the same commit, the topic with this review's start time (`checkout 14:05`), the severities, one angle, the names of the private files that stay closed, the full path of `show.mjs` for reading files (`help` first, never raw), the memory conventions to read first, and two rules: change nothing but your own record, and run nothing from another person's change (tests, build, install) without the user's yes.
- Each agent saves what it found, also when it found nothing, as one record with the first line `FINDINGS <project>: <topic> at <commit>, round <two digits>, <angle>`, the commit as the lead wrote it.
- The lead reads a round with one search, for example `"FINDINGS acme/shop: checkout 14:05 at 3f2a91c, round 02"`. An angle without a record did not run, so its round is not clean.
- The lead decides on each finding: right, or rejected with a reason. Where agents disagree, the stricter one stands until evidence refutes it. A replacement that an agent proposes is new text: the lead merges them all into one version, and every agent reads that one. The user gets one report with both, as in steps 4 and 5 of the skill, which also say when anything may be edited.
- An agent without SAIHM, with another SAIHM identity than the lead, or whose save fails gives the lead its findings, or that it found none, in its answer: that counts as its record.
