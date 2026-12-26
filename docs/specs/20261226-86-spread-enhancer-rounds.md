# A short disturbance does not change the enhancers benchmark

**Status:** planned. **Issue:** #86
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#74](./20261226-74-show-disturbing-programs.md) decision 2

The benchmark did all rounds of one case before the next case. Another program that worked for some seconds then made many rounds of that case slower, for all libraries. Now each turn measures all cases, so a short disturbance changes only a few rounds of each case.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **Each turn measures all cases one time, always in the same sequence.** The signals benchmark does the same since [#76](./20261226-76-agree-between-runs.md) (decision 4). In each case, the libraries still take turns.
2. **A full run keeps its 25 rounds.** Each round already had its own page, so the new sequence opens no more pages.
3. **The search for other programs adds the parts of a case from all turns.** The limit of 50% is thus for the average of the case, as in #76 (decision 12). The run does not name a program that uses all cores for ten seconds, because the medians stay the same.
4. **For the check of this issue, the other program uses all cores for ten seconds.** This is the strongest disturbance that one program can make with the processor. It starts at a different time in each run.
5. **Two runs agree if `pnpm bench:compare` finds no difference.** Its limits stay the same, because higher limits would hide a real change.
6. **The recorded results stay as they are.** Only the sequence changes, and `--record` refuses a commit that is not on `main`.

## Out of scope

- New recorded results. `/benchmark` always records both benchmarks → #79
- A disturbance that lasts for a large part of the run → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Each turn measures all cases, or a text says why this is not possible or does not help. | `benchmarks/e2e/enhancers.test.ts`: "each turn measures all cases". | |
| Two full runs in sequence agree while another program works for ten seconds in each run. | `pnpm bench enhancers` two times, with a program that uses all cores for ten seconds. Then `pnpm bench:compare`. The old code gets the same check. | |
| The time of a full run is in the pull request, before and after. | One full run of the old code and one of the new code, on a computer without other work. | |
