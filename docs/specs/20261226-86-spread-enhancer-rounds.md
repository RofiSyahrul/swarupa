> **Superseded in part by [#91](./20270101-91-193-ignore-short-disturbances.md):** decision 3 (the limit is for the median of the turns, and not for the average).

# A short disturbance does not change the enhancers benchmark

**Status:** implemented. **Issue:** #86
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#74](./20261226-74-show-disturbing-programs.md) decision 2

The benchmark did all rounds of one case before the next case. Another program that worked for some seconds then made many rounds of that case slower, for all libraries. Now each turn measures all cases, so a short disturbance changes only a few rounds of each case.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **Each turn measures all cases one time, always in the same sequence.** The signals benchmark does the same since [#76](./20261226-76-agree-between-runs.md) (decision 4). In each case, the libraries still take turns.
2. **A full run keeps its 25 rounds.** Each round already had its own page, so the new sequence opens no more pages.
3. **The search for other programs adds the parts of a case from all turns.** The limit of 50% is thus for the average of the case, as in #76 (decision 12). A program that uses all cores for ten seconds is near this limit, so the run can still name it → #91.
4. **For the check of this issue, the other program is eight processes that fill the memory without a pause.** They use all cores, and the rounds then need 1.5 to 3.4 times as long. The first version of this decision had a program that used only the processor. It did not slow the rounds, so it proved nothing.
5. **Two runs agree if `pnpm bench:compare` finds no difference.** Its limits stay the same, because higher limits would hide a real change.
6. **The recorded results stay as they are.** Only the sequence changes, and `--record` refuses a commit that is not on `main`.

## Out of scope

- New recorded results. `/benchmark` always records both benchmarks → #79
- A report that names only the programs that can change a median → #91
- The two times of plain JavaScript in "Remove 1,000 components" → #92
- A disturbance that lasts for a large part of the run → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Each turn measures all cases, or a text says why this is not possible or does not help. | `benchmarks/e2e/enhancers.test.ts`: "each turn measures all cases". | The test failed with the old sequence, and passes now. All 35 tests of `pnpm test:bench` pass. |
| Two full runs in sequence agree while another program works for ten seconds in each run. | `pnpm bench enhancers` two times, with the program of decision 4 for ten seconds. Then `pnpm bench:compare`. The old code gets the same check. | "All 154 medians agree", between the two runs and with a run without the program. The old code passes this check too, because ten seconds are only a part of one case. With two minutes, the old code differed in 14 of 154 medians, by up to 286%, all in "Update every tenth row". The new code agreed in all 154. |
| The time of a full run is in the pull request, before and after. | One full run of the old code and one of the new code, on a computer without other work. | 475 seconds before, and 480 seconds after, on an Apple M2 with Chrome 159. Two earlier runs needed 488 and 536 seconds, and some of their rounds were slow without a known cause. |

Two undisturbed runs of the new code differed in 2 of 154 medians, both in the case of #92. The old code had such slow rounds too, but fewer. It is not known if the new sequence causes the difference.
