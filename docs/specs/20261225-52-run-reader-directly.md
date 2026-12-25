# A reader runs directly after a signal that it read changes

**Status:** implemented. **Issue:** #52
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#11](./20261225-11-compare-signal-engines.md) "Out of scope", the line about a faster Swarupa

Before, a computed value that read 1,000 signals compared them in the sequence of the reads, until it found the changed one. Now it compares the changed signal first. It thus knows with one comparison that it must run.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **A reader keeps the link of the first signal that changed after its last run, and compares this one first.** If the value is different, the reader runs. If it is the same, the reader compares all its sources, as before.
2. **A reader does this only if its last run read no computed value.** A computed value can stop the effect that asks it, or put a signal back to its old value. If the reader compares a later signal first, it runs when it must not. The experiment in the issue did not have this rule.
3. **The rule is for the full reader, and not for the place of the signal in the sequence.** A reader that reads 1,000 signals and then a computed value is thus not faster. The place needs work at each read.
4. **One field, `nextCheck`, has the link and the other states of the next check.** It replaces `mustRun`. A version with two new fields made the start of 10,000 effects about 23% slower.
5. **A read looks for the link of the last run first.** The other checks come after it, because most reads end there. The sequence of the effects stays the same, also after a repeated read.
6. **A test counts the comparisons, and no test measures the time.** It replaces `Object.is()` with a counter, because effects and computed values behave the same as before.
7. **The line in #11 changes only for this case.** Each other loss needs its own issue.

## Out of scope

- The effects of a computed value that keeps its result → #53
- The other cases for the goal of 7 wins → #54
- The recorded results of the benchmark → #14

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| An effect or a computed value still does not run when a signal changes and gets its old value again. | Unit tests: other code gives a signal its old value, for an effect and for a computed value. A computed value that the effect read earlier also does this. | `signals.test.ts`: "a computed value does not calculate when a signal gets its old value again", "an effect that got -0 after 0 …", and "an effect does not run when its computed value gives a signal its old value again". Each one failed with a defect in the code. |
| A reader still asks its computed values in the sequence of the reads. It does not calculate one that it does not need. | Unit tests: a computed value that the effect read before the signal can still stop the effect. A computed value that the next run does not read does not calculate. By hand: the old and the new code run the same random programs. | `signals.test.ts`: "an effect does not run after a computed value stops it, also when it read the signal later", and "an effect calculates only the computed values that its next run needs". 100,000 random programs gave the same runs, values and sequence as `origin/main`. The same check found a defect of an earlier version in 64 programs. |
| The case is a win, and the rules of the issue are true. The spec has all 13 cases and the size before and after, from full runs on the same computer. No check judges the time. | `pnpm bench signals` two times on `origin/main` and two times on the branch, and `pnpm size` on both. | The time is 0.94 and 0.92 of the time of the fastest other engine. "Results" has all cases. No other case is more than 3.3% slower. The size was 4,115 bytes, and is 4,210 bytes: 95 more. No code compares a time with a limit. |

## Results

These are four full runs with Node 24.22.2 on an Apple M2, in the sequence before, after, before, after. Other programs also used the computer. The ratio is the time of Swarupa divided by the time of the fastest other engine.

| Case | Before, ms | After, ms | Ratio before | Ratio after |
|---|---|---|---|---|
| Create 10,000 signals and effects | 0.664, 0.580 | 0.586, 0.589 | 1.40, 1.34 | 1.35, 1.36 |
| Create 10,000 computed values | 0.848, 0.758 | 0.757, 0.754 | 1.22, 1.19 | 1.17, 1.19 |
| Stop 10,000 effects | 0.108, 0.096 | 0.111, 0.094 | 0.58, 0.55 | 0.63, 0.54 |
| 1 change starts 10,000 effects | 0.274, 0.261 | 0.251, 0.253 | 1.11, 1.07 | 1.03, 1.04 |
| 10,000 signals change, 1 effect each | 0.322, 0.323 | 0.323, 0.325 | 0.86, 0.86 | 0.86, 0.88 |
| 10,000 signals change, no reader | 0.093, 0.093 | 0.094, 0.094 | 0.84, 0.84 | 0.85, 0.85 |
| **1 of 1,000 signals changes, 1 computed value reads all** | 0.0253, 0.0252 | 0.0186, 0.0185 | 1.29, 1.22 | **0.94, 0.92** |
| 1 of 1,000 computed values changes, 1 effect reads all | 0.0357, 0.0354 | 0.0338, 0.0346 | 1.39, 1.39 | 1.33, 1.35 |
| Chain of 1,000 computed values | 0.065, 0.065 | 0.065, 0.065 | 1.69, 1.69 | 1.74, 1.71 |
| Diamond with 10 levels, 100 changes | 0.190, 0.184 | 0.191, 0.186 | 1.56, 1.53 | 1.58, 1.54 |
| Same result, 10,000 effects | 0.145, 0.148 | 0.148, 0.149 | 39.53, 40.94 | 40.43, 40.52 |
| An effect switches between 1,000 sources | 0.0312, 0.0314 | 0.0295, 0.0315 | 0.97, 0.99 | 0.92, 1.00 |
| Read 1 computed value 100,000 times | 0.398, 0.398 | 0.369, 0.325 | 1.68, 1.68 | 1.57, 1.37 |

**The margin of the win is small.** The time of Preact Signals changes from process to process, from 0.019 to 0.029 ms. V8 compiles its code with the best compiler near the middle of the 100 rounds. The median is also there.

The last version before a small correction had the ratios 0.98 and 0.89, with the same time for Swarupa. A later full run can thus miss the limit of 0.95. With 60 processes for each engine, the final ratio was 0.92: 0.0185 ms for Swarupa and 0.0201 ms for Preact Signals.
