# The maintainer knows how the signals can win 7 of 13 cases

**Status:** planned. **Issue:** #54
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)

Swarupa wins 6 of the 13 cases of the signals benchmark, and the goal is 7. Nobody knew a change that wins one more case. This spec has the profile of each other case, the possible changes with their measured effect, and a recommendation.

The user approved decisions 1 to 7 on 2027-01-01.

## Decisions

1. **This issue does not change the library.** The issue says that each change to the library gets its own issue. The new issue does not exist yet. If the recommendation is "continue", this work files it with the measured design, the milestone "Performance" and its labels. "Out of scope" then gets its number.
2. **The text is in this spec.** The recorded results and the page of the benchmarks stay the same until the next `/benchmark`.
3. **The missing bytes come from the existing code, without a change of behavior.** `main` has 5,118 bytes, and the limit is 5,119. The recommendation is "continue" only if a prototype has at most 5,119 bytes.
4. **If no prototype is small enough, the text says so.** The user then selects a higher limit with a new ADR, or a stop at 6 wins.
5. **The final prototype gets the full proof.** It passes all unit tests, and random programs give the same runs and values as `main`. Two full runs in sequence show 7 wins, and no case more than 5% slower. `main` and the prototype each run in both folders, because the folder alone can change a time by 5%.
6. **Each single change gets a shorter measurement of all 13 cases.** The text says how many processes it had.
7. **The search ends at 7 safe wins, and tries only small changes.** A new algorithm, such as the single loop of alien-signals for a chain, gets a name in the text, but no measurement. This is an exception to the second criterion.

## Design

1. Profile each case that is not a win. Compare the work with the fastest engine, and remove one part at a time to measure its cost.
2. Make a prototype of each small change in `.scratch/`, which Git ignores. Measure its size and all 13 cases.
3. Put the useful changes together, and save bytes until the prototype has at most 5,119.
4. Do the proof of decision 5. Then write the results here, and file the new issue.

## Out of scope

- New recorded results: the user runs `/benchmark` after that change → not planned
- A new algorithm for chains and diamonds → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text has the profile of each case that is not a win, and what Swarupa does there that the fastest engine does not do. | "Design" has one row for each of the 7 cases, with the measured cost of each part. The numbers come from the output of the scripts. | |
| It names each possible change, with a measured effect on all 13 cases and on the size. | "Design" has a table with one column for each change. A new algorithm has only its name (decision 7). The final prototype has the proof of decision 5. | |
| It recommends to continue or to stop. Each change to the library gets its own issue. | "Design" has the recommendation. The new issue has a link here, the milestone and the labels. `git diff origin/main` has no file in `packages/`. | |
