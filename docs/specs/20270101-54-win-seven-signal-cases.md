# The maintainer knows how the signals can win 7 of 13 cases

**Status:** implemented. **Issue:** #54
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)

Swarupa won 6 of the 13 cases of the signals benchmark in #53, and the goal is 7. One of them is at the limit, so `main` wins only 5 in the new runs. Nobody knew a change that wins more. This spec has the profile of each other case, the possible changes with their measured effect, and a recommendation.

The user approved decisions 1 to 7 on 2027-01-01.

## Decisions

1. **This issue does not change the library.** The issue says that each change to the library gets its own issue. The new issue is #181.
2. **The text is in this spec.** The recorded results and the page of the benchmarks stay the same until the next `/benchmark`.
3. **The missing bytes come from the existing code, without a change of behavior.** `main` has 5,118 bytes, and the limit is 5,119. The recommendation is "continue" only if a prototype has at most 5,119 bytes.
4. **If no prototype is small enough, the text says so.** The user then selects a higher limit with a new ADR, or a stop at 6 wins.
5. **The final prototype gets the full proof.** It passes all unit tests, and random programs give the same runs and values as `main`. Two full runs in sequence show 7 wins, and no case more than 5% slower. `main` and the prototype each run in both folders, because the folder alone can change a time by 5%.
6. **Each single change gets a shorter measurement of all 13 cases.** The text says how many processes it had.
7. **The search ends at 7 safe wins, and tries only small changes.** A new algorithm, such as the single loop of alien-signals for a chain, gets a name in the text, but no measurement. This is an exception to the second criterion.

## Recommendation

**Continue, with #181.** Five small changes together win 7 of the 13 cases, in two full runs in sequence. No case gets slower. With two small rewrites, the size goes from 5,118 to 5,115 bytes. The rules of #54 permit 300 bytes for the goal. [#53](./20261231-53-skip-same-result.md) counted 266 so far, and this change removes 3.

**One difference of behavior stays.** When code of a scope runs directly in another running effect, this effect does not follow what the code reads. On `main`, it does. We found two such cases, and no public function leads to them in a real browser:

- A cleanup reads a signal when its scope stops directly in an effect.
- An `IntersectionObserver` of a test answers in an effect, and a function of `onVisible()` then reads a signal.

This is an exception to decisions 3 and 5. The maintainer decides in #181 if it is acceptable. We found no small change for an 8th win.

## Design

**Method.** All numbers come from one Apple M2 with Node 24.22.2. The code of `main` is `07cc5ac`. Changed copies of the library ran in the signals benchmark, with 500 rounds as a warm-up and 500 measured rounds.

### The cases that are not wins

On `main`, 8 cases are not wins. "Ratio" is the time of `main` divided by the time of the fastest engine, in two full runs. That engine is Preact Signals in the third case, and alien-signals in all others. The costs come from copies without one part, with 7 processes for each case. These copies lose behavior, so they are not proposals. They already had some of the changes below, so the costs are not exact for `main`. The results of the changes 1 to 3, A and B come from the next section.

| Case | Ratio | What Swarupa does, and the fastest engine does not |
|---|---|---|
| Create 10,000 signals and effects | 1.42, 1.42 | Each run sets the owner, the reader and the mark for `flush()` one by one. With change 1, the time is 6% lower, but this is not certain. Each effect also gets a function that stops it, as in alien-signals. With 25 processes, the time without it was 2% lower in one measurement, and 5% in another. In the profile, `effect()` has 30% of the time, and the garbage collector 13%. For alien-signals, the garbage collector has 6%. Nobody measured the rest. |
| Create 10,000 computed values | 1.32, 1.32 | A computed value has 13 fields, and in alien-signals it has 7. Three fields less make no clear difference, with 25 processes. Both engines have a `try` block around the first calculation, and a copy without it is not faster. V8 gives each process of `main` one of two times, near 0.74 and 0.80 ms. The prototype has them near 0.63 and 0.73 ms, and alien-signals has only one. At 0.63 ms, the ratio is 1.12, so also the low time is not a win. |
| 1 change starts 10,000 effects | 1.10, 1.10 | A change notes its link in each effect, and the check before the run reads it again. Without the note, the time is 16% lower, and without the check 17% lower. The call that removes old links costs 11%, although there are none. A `finally` block costs 9%, but Preact Signals has one too. Preact Signals keeps the waiting effects in a linked list, and Swarupa fills a new array each time. |
| 10,000 signals change, 1 effect each | 1.08, 0.97 | Swarupa fills a new array of waiting effects each time, and alien-signals uses the same one again. Swarupa notes a link in each effect, and alien-signals sets a flag. With change 2, the time is 5% lower, and with change 3 7% lower. Neither is certain alone. The processes of `main` are near 0.31 or 0.35 ms, so the case is not a certain win. |
| 1 of 1,000 computed values changes, 1 effect reads all | 1.45, 1.48 | The effect calls a function of each value to find the changed one. alien-signals reads a flag of each value in one loop. A faster loop in Swarupa (B) needs 11% less time. |
| Chain of 1,000 computed values | 1.74, 1.75 | Each value asks the one before it, so 1,000 calls are inside each other. The change also goes through the chain with nested calls. alien-signals does both in loops. A read that skips the check of a fresh value (A) is 10% faster. |
| Diamond with 10 levels, 100 changes | 1.51, 1.42 | The nested calls are the same as in the chain. No part alone costs more than 3%, which is less than the noise of this case. |
| Read 1 computed value 100,000 times | 1.82, 1.82 | Each read calls a function for the result, then looks at the reader and a possible error. With change 1, the time is 19% lower. Without the check for an error, it is 19% lower again. alien-signals does not keep an error as a result. |

### The possible changes

Each change passes the 326 unit tests of the library. Only change 1 changes the behavior, as "Recommendation" says. Columns 1 to 5 show the change from `main`, with 9 processes for each case. Columns A and B show the change from the first prototype with 5,119 bytes, also with 9 processes. Less than 0% is faster.

1. **One variable has the owner and the reader.** A reader is always the owner of its work. One number then says if the code follows what it reads, does other work, or can call `flush()`.
2. **The waiting effects are in a circle.** Each effect has the next one. This replaces the array, and the field that says if an effect waits.
3. **A run looks for old links first.** It calls the function that removes them only if there are some.
4. **An effect notes the changed link itself.** Before, it shared a function with the computed values.
5. **A batch uses the same function as other work to set the owner.** This only saves bytes.

| Case | 1 | 2 | 3 | 4 | 5 | A | B |
|---|---|---|---|---|---|---|---|
| Create 10,000 signals and effects | -6% | 0% | -7% | +1% | 0% | -1% | -4% |
| Create 10,000 computed values | -6% | -8% | -5% | -8% | -8% | -13% | -12% |
| Stop 10,000 effects | 0% | 0% | -1% | 0% | 0% | 0% | 0% |
| 1 change starts 10,000 effects | -5% | -6% | -8% | -7% | 0% | 0% | 0% |
| 10,000 signals change, 1 effect each | +8% | -5% | -7% | 0% | 0% | 0% | 0% |
| 10,000 signals change, no reader | 0% | 0% | -1% | 0% | 0% | 0% | 0% |
| 1 of 1,000 signals changes, 1 computed value reads all | -4% | 0% | 0% | 0% | 0% | 0% | 0% |
| 1 of 1,000 computed values changes, 1 effect reads all | -5% | -1% | 0% | 0% | 0% | +1% | -8% |
| Chain of 1,000 computed values | +1% | 0% | -2% | -1% | -1% | -8% | +1% |
| Diamond with 10 levels, 100 changes | -7% | -8% | 0% | -6% | 0% | +5% | +8% |
| Same result, 10,000 effects | 0% | 0% | 0% | 0% | +4% | -4% | 0% |
| An effect switches between 1,000 sources | -2% | 0% | 0% | 0% | 0% | 0% | 0% |
| Read 1 computed value 100,000 times | -19% | 0% | 0% | 0% | 0% | -2% | 0% |
| **Size, bytes** | +2 | -4 | +8 | +8 | -7 | +8 | +9 |

**The sizes do not add up,** because gzip compresses the parts together. The five changes give 5,119 bytes, and the correction below makes this 5,125. Two rewrites without an effect on the behavior give 5,115: a computed value notes a change with the same code as an effect, and one declaration moves.

**A and B are not in the prototype.** In A, a read skips the check of a fresh computed value. In B, the check of the sources has a faster loop. Each one needs 5,124 bytes with the final prototype, and wins no case. The table shows a slower diamond for both, but this is noise. With 25 processes, A is 7% faster there, and B 4%. A is then 10% faster in the chain, and B 11% faster in "1 of 1,000 computed values changes".

**Some columns have noise.** V8 gives some processes a slow or a fast time. Differences below 10% are not certain for both "Create" cases, the diamond and "10,000 signals change, 1 effect each". For example, change 5 cannot make a computed value 8% faster. The full runs below are the evidence.

**Possible, but not measured:** one loop without nested calls for chains and diamonds, as in alien-signals (decision 7).

### The full runs of the prototype

These are two full runs of `main` and two of the final prototype, one in each of two folders. The times are in ms, from the 30 processes of each version. The last two columns compare with the fastest other engine, in each of the two runs. A win is bold.

No other program disturbed these runs. A third run of the final prototype also had 7 wins, but a system program disturbed it, so it does not count.

| Case | `main` | Prototype | Change | `main` | Prototype |
|---|---|---|---|---|---|
| Create 10,000 signals and effects | 0.4845 | 0.4481 | -7.5% | 1.42, 1.42 | 1.31, 1.32 |
| Create 10,000 computed values | 0.7424 | 0.7262 | -2.2% | 1.32, 1.32 | 1.29, 1.28 |
| Stop 10,000 effects | 0.1050 | 0.1045 | -0.5% | **0.79, 0.79** | **0.79, 0.79** |
| 1 change starts 10,000 effects | 0.2937 | 0.2419 | -17.7% | 1.10, 1.10 | **0.91, 0.92** |
| 10,000 signals change, 1 effect each | 0.3104 | 0.2540 | -18.2% | 1.08, 0.97 | **0.78, 0.78** |
| 10,000 signals change, no reader | 0.0415 | 0.0415 | -0.1% | **0.63, 0.63** | **0.63, 0.63** |
| 1 of 1,000 signals changes, 1 computed value reads all | 0.0106 | 0.0102 | -3.8% | **0.85, 0.84** | **0.81, 0.80** |
| 1 of 1,000 computed values changes, 1 effect reads all | 0.0245 | 0.0231 | -5.6% | 1.45, 1.48 | 1.40, 1.39 |
| Chain of 1,000 computed values | 0.0433 | 0.0423 | -2.4% | 1.74, 1.75 | 1.70, 1.71 |
| Diamond with 10 levels, 100 changes | 0.1686 | 0.1558 | -7.6% | 1.51, 1.42 | 1.37, 1.38 |
| Same result, 10,000 effects | 0.0012 | 0.0011 | -8.7% | **0.63, 0.60** | **0.57, 0.55** |
| An effect switches between 1,000 sources | 0.0222 | 0.0219 | -1.8% | **0.78, 0.79** | **0.77, 0.77** |
| Read 1 computed value 100,000 times | 0.2935 | 0.2392 | -18.5% | 1.82, 1.82 | 1.48, 1.48 |

`main` wins 5 cases here, and won 6 in [#53](./20261231-53-skip-same-result.md). The difference is "10,000 signals change, 1 effect each", which had 0.93 and 0.94 there.

**The behavior.** 100,000 random programs gave the same runs, values, errors and sequence on `main` and on the final prototype. They ran in four modes, as in #53, and do not include the difference in "Recommendation". The test found each of three defects that we put into the prototype. A chain can have the same length as before.

**A correction after the review.** The first prototype crashed when a function of `onVisible()` ran in another effect. The correction is in the final prototype. The programs above now call such a function in another effect, but without following it. In 100,000 more programs, the effect can follow it. These looked only for a crash, and found none.

## Out of scope

- The change of the library → #181
- New recorded results: the user runs `/benchmark` after that change → not planned
- A new algorithm for chains and diamonds → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text has the profile of each case that is not a win, and what Swarupa does there that the fastest engine does not do. | "Design" has one row for each case that is not a win. Each row has the difference to the fastest engine, and the measured costs. The numbers come from the output of the scripts. | "The cases that are not wins" has 8 rows. A script compared the times and ratios with the raw files. |
| It names each possible change, with a measured effect on all 13 cases and on the size. | "Design" has a table with one column for each change. A new algorithm has only its name (decision 7). The final prototype has the proof of decision 5. | "The possible changes" has 7 changes, with all 13 cases and the size. The final prototype has 7 wins in two full runs, and passes `pnpm check` with 877 tests. |
| It recommends to continue or to stop. Each change to the library gets its own issue. | "Recommendation" says it. The new issue names this spec, and has the milestone and the labels. `git diff origin/main` has no file in `packages/`. | The recommendation is to continue. #181 has the milestone "Performance" and the labels `enhancement` and `needs-triage`. The diff has only this file. |
