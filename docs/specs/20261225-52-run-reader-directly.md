# A reader runs directly after a signal that it read changes

**Status:** planned. **Issue:** #52
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#11](./20261225-11-compare-signal-engines.md) "Out of scope", the line about a faster Swarupa

When 1 of 1,000 signals changes, a computed value that reads all of them first compares each one with its old value. Now it compares the changed signal first. It thus knows with one comparison that it must run.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **A reader keeps the link of the first signal that changed after its last run, and compares this one first.** If the value is different, the reader runs. If it is the same, the reader compares all its sources, as before.
2. **A reader does this only if its last run read no computed value.** A computed value can stop the effect that asks it, or put a signal back to its old value. If the reader compares a later signal first, it runs when it must not. The experiment in the issue did not have this rule.
3. **The rule is for the full reader, and not for the place of the signal in the sequence.** A reader that reads 1,000 signals and then a computed value is thus not faster. The place needs work at each read.
4. **One field, `nextCheck`, has the link and the other states of the next check.** It replaces `mustRun`. A version with two new fields made the start of 10,000 effects about 23% slower.
5. **A read looks for the link of the last run first.** The other checks come after it, because most reads end there. The sequence of the effects stays the same, also after a repeated read.
6. **No test proves that the comparison is first.** Effects and computed values behave the same, so only the time shows it. The tests protect the behavior.
7. **The line in #11 changes only for this case.** Each other loss needs its own issue.

## Out of scope

- The effects of a computed value that keeps its result → #53
- The other cases for the goal of 7 wins → #54
- The recorded results of the benchmark → #14

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| An effect or a computed value still does not run when a signal changes and gets its old value again. | Unit tests: a signal gets its old value from other code, for an effect and for a computed value, and from a computed value that the effect read earlier. | `signals.test.ts`: "a computed value does not calculate when a signal gets its old value again", "an effect that got -0 after 0 …", and "an effect does not run when its computed value gives a signal its old value again". Each one failed with a defect in the code. |
| A reader still asks its computed values in the sequence of the reads. It does not calculate one that it does not need. | Unit tests: a computed value that the effect read before the signal can still stop the effect. A computed value that the next run does not read does not calculate. By hand: the old and the new code run the same random programs. | `signals.test.ts`: "an effect does not run after a computed value stops it, also when it read the signal later", and "an effect calculates only the computed values that its next run needs". 100,000 random programs gave the same runs, values and sequence as `origin/main`. The same check found a defect of an earlier version in 64 programs. |
| The case is a win, and the rules of the issue are true. The spec has all 13 cases and the size before and after, from full runs on the same computer. No check judges the time. | `pnpm bench signals` two times on `origin/main` and two times on the branch, and `pnpm size` on both. | **Partly true.** The case is a win in the second full run, and not in the first: 0.98 and 0.89 of the fastest other engine. See "Results". No other case is more than 5% slower. The size was 4,115 bytes, and is 4,200 bytes: 85 more. No code compares a time with a limit. |

## Results

Four full runs with Node 24.22.2 on an Apple M2, in the sequence before, after, before, after. Other programs also used the computer. The ratio is the time of Swarupa divided by the time of the fastest other engine.

| Case | Before, ms | After, ms | Ratio before | Ratio after |
|---|---|---|---|---|
| Create 10,000 signals and effects | 0.591, 0.573 | 0.588, 0.577 | 1.37, 1.32 | 1.36, 1.34 |
| Create 10,000 computed values | 0.766, 0.818 | 0.775, 0.759 | 1.19, 1.28 | 1.20, 1.18 |
| Stop 10,000 effects | 0.093, 0.112 | 0.094, 0.094 | 0.53, 0.64 | 0.54, 0.53 |
| 1 change starts 10,000 effects | 0.255, 0.253 | 0.257, 0.256 | 1.02, 1.05 | 1.03, 1.04 |
| 10,000 signals change, 1 effect each | 0.361, 0.323 | 0.323, 0.324 | 0.96, 0.87 | 0.87, 0.88 |
| 10,000 signals change, no reader | 0.092, 0.093 | 0.094, 0.093 | 0.84, 0.84 | 0.85, 0.84 |
| **1 of 1,000 signals changes, 1 computed value reads all** | 0.0252, 0.0251 | 0.0185, 0.0185 | 1.25, 1.30 | **0.98, 0.89** |
| 1 of 1,000 computed values changes, 1 effect reads all | 0.036, 0.036 | 0.034, 0.034 | 1.40, 1.39 | 1.33, 1.32 |
| Chain of 1,000 computed values | 0.065, 0.067 | 0.065, 0.066 | 1.68, 1.78 | 1.71, 1.73 |
| Diamond with 10 levels, 100 changes | 0.185, 0.188 | 0.182, 0.186 | 1.53, 1.56 | 1.51, 1.54 |
| Same result, 10,000 effects | 0.147, 0.150 | 0.149, 0.148 | 40.0, 40.5 | 40.7, 40.3 |
| An effect switches between 1,000 sources | 0.031, 0.032 | 0.029, 0.030 | 0.97, 1.01 | 0.91, 0.94 |
| Read 1 computed value 100,000 times | 0.398, 0.398 | 0.398, 0.398 | 1.69, 1.68 | 1.68, 1.68 |

Swarupa needed 0.0185 ms in both runs. The time of Preact Signals changes from process to process, between 0.019 and 0.029 ms. V8 compiles its code with the best compiler near the middle of the 100 rounds, and the median is there. A full run has five processes, so its ratio depends on luck.

With 60 processes for each engine, the medians were 0.0185 ms for Swarupa, 0.0223 ms for Preact Signals and 0.0235 ms for alien-signals. This is a ratio of 0.83.
