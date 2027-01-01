# The maintainer knows what slow rounds mean in the enhancers benchmark

**Status:** implemented. **Issue:** #92
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)

In some rounds, plain JavaScript needs about 3.7 ms to remove 1,000 components, and not 2.8 ms. Two full runs could thus differ in this median. The measurements found two kinds of slow rounds. The cause of one is proven: a lower clock of the processor. The cause of the other is not known. The README now explains both, and the skill `/benchmark` says what to do.

## Decisions

1. **The code of plain JavaScript stays the same.** When a program removes the listeners one by one, and not with `abort()`, it needs the same time. Code without `abort()` had slow rounds of both kinds too.
2. **The sequence of the libraries stays the same.** All slow rounds of the second kind came directly after petite-vue, but plain JavaScript almost always has this place. A test of the place had 450 rounds after petite-vue and 300 after other libraries, and none was slow. There is thus no proof for a change.
3. **The table and the JSON file do not show two levels for `enhancers`.** The rule of `signals` does not find this case in the recorded results. A rule that finds it also shows levels in up to 27 other results of one run. Most of these have only a few slow rounds, which cannot move a median.
4. **`pnpm bench:compare` does not mark such a difference with `level`.** A lower clock changes all libraries together. The mark would thus accept a run that must not count.
5. **The README of `enhancers` describes both kinds of slow rounds, and says which cause is not known.** A maintainer can then tell them apart from the rounds in the JSON file.
6. **The skill `/benchmark` says to run again if only this case differs.** It sends the maintainer to the README, and not to a new search for the cause. After three such runs, it stops, and the maintainer decides.
7. **The limit of 10% and the recorded results stay as they are.** The last five runs agree with this limit.

## What the measurements show

| | All libraries are slow | Only plain JavaScript is slow |
|---|---|---|
| How often | Many turns in sequence, for some minutes | 5 of 150 rounds in six full sequences, and then 0 of 750. In three of five older runs, 5 to 13 of 25 rounds |
| Script time | Up to 1.4 times as long | 0.8 to 0.9 ms longer, mostly in `abort()` |
| Cycles of the processor | Almost the same: 12.3 and 12.1 million for plain JavaScript | Almost the same |
| Clock | 2.6 GHz, and not 3.3 GHz | The same |
| Cause | The computer lowers the clock | Not known. The page does not calculate more during this time |

The second kind did not occur in tests with a low battery, or beside one to four programs that each used 60% of a core. This does not prove that they have no effect.

The first criterion of the issue is thus met only in part: the cause of the second kind stays open. The user accepted this, and the pull request closes the issue.

## Out of scope

- The reason why macOS lowers the clock → not planned
- A search for the second cause with the tools of macOS that need administrator rights → not planned
- A check of the clock in each full run → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says what causes the slow rounds. | Read `benchmarks/enhancers/README.md`. It must name the proven cause, and say that the other one is not known. A new subagent plans six situations from the skill. | Met in part. The section "Slow rounds" names the lower clock, and says that the cause of the second kind is not known. The user accepted this. All six plans had the correct steps and stops. |
| Five full runs in sequence on a quiet computer agree in this case, or the results show both levels, as in the signals benchmark. | `pnpm bench enhancers` five times, and `pnpm bench:compare` for each pair. | All ten pairs: "All 154 medians agree". The medians of this case are 2.75, 2.70, 2.72, 2.73 and 2.72 ms. No run reported another program. The first run began on AC power, and the others were on battery. |
