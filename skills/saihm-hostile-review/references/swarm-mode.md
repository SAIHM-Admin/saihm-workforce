# Swarm mode

Several agents review together, one of them the lead.

- The lead freezes the target and gives every agent the same commit, the topic with this review's start time (`checkout 14:05`), the severities, one angle, the names of the private files that stay closed, the memory conventions to read first, and two rules: change nothing but your own record, and run nothing from another person's change (tests, build, install) without the user's yes.
- Each agent saves what it found, also when it found nothing, as one record with the first line `FINDINGS <project>: <topic> at <commit>, round <two digits>, <angle>`, the commit as the lead wrote it.
- The lead reads a round with one search, for example `"FINDINGS acme/shop: checkout 14:05 at 3f2a91c, round 02"`. An angle without a record did not run, so its round is not clean.
- The lead decides on each finding: right, or rejected with a reason. The user gets one report with both, as in step 4 of the main skill, which also says when something may be edited.
- Without SAIHM the agents give their findings to the lead in their answers.
