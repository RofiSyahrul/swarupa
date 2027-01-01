# Effects start faster after a change

**Status:** implemented. **Issue:** #181
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)

Swarupa won 5 or 6 of the 13 cases of the signals benchmark, and the goal is 7. [#54](./20270101-54-win-seven-signal-cases.md) found five small changes that win 7 cases together. This issue puts them in the library.

The user approved decisions 1 to 8 on 2027-01-01. Decision 8 came during the build, after the review.

## Decisions

1. **The library gets the five changes of #54, with its two small rewrites.** The ideas A and B of #54 stay out, because they win no case and need more bytes than the limit permits.
2. **An effect does not follow what code of a different scope reads directly in it.** On `main`, it does. One variable now has the owner and the reader, and most of the speed comes from this. `untracked()` and the cleanups of an effect already work in this way.
3. **Only this spec describes the difference.** No public function leads to it in a real browser. A test shows that no error occurs, but no test says if the effect follows the read.
4. **The proof of the speed has two full runs of `main` and two of the new code.** Each version runs one time in each of two folders, because the folder alone can change a time by 5%. If another program disturbs a run, we repeat it. This spec then says so.
5. **Random programs compare the new code with `main`.** They do not include the difference of decision 2. More programs include it, and look only for a crash.
6. **The public API and the ADRs stay the same.** The changeset is a `patch`, and names only the speed.
7. **The recorded results stay the same until the user runs `/benchmark` after the merge.**
8. **An effect still waits if its microtask cannot start.** This can occur when a signal changes near the limit of the call stack. On `main`, the effect then never runs again. The random programs do not include this case.

## Design

1. A number, the mode, says what the current code does. With 0, `flush()` can interrupt it. With 1, it is work, and `flush()` is an error. With 2, it is also the work of an effect or a computed value, and the current owner follows what it reads.
2. The waiting effects are in a circle. Each one has the next one, and the batch removes this connection before the effect runs. An effect that waited thus keeps no other effect in memory.
3. A run calls the function that removes old links only if there are some.
4. An effect notes the changed link itself, and not in a function that a computed value shares.
5. A batch uses `runWith()` to set the owner, as other work does.

The two cases of decision 2 are:

- A cleanup reads a signal when its scope stops directly in an effect.
- An `IntersectionObserver` of a test answers in an effect, and a function of `onVisible()` then reads a signal.

## Results

The times are in ms, from the 30 processes of each version, on one Apple M2 with Node 24.22.2. The last two columns compare with the fastest other engine, in each of the two runs. A win is bold.

| Case | `main` | New code | Change | `main` | New code |
|---|---|---|---|---|---|
| Create 10,000 signals and effects | 0.4839 | 0.4464 | -7.7% | 1.42, 1.42 | 1.31, 1.31 |
| Create 10,000 computed values | 0.7844 | 0.7258 | -7.5% | 1.37, 1.42 | 1.29, 1.29 |
| Stop 10,000 effects | 0.1052 | 0.1044 | -0.8% | **0.79, 0.79** | **0.78, 0.78** |
| 1 change starts 10,000 effects | 0.2933 | 0.2424 | -17.4% | 1.09, 1.08 | **0.90, 0.91** |
| 10,000 signals change, 1 effect each | 0.3111 | 0.2537 | -18.4% | **0.94**, 1.09 | **0.79, 0.78** |
| 10,000 signals change, no reader | 0.0416 | 0.0416 | 0.1% | **0.63, 0.63** | **0.63, 0.63** |
| 1 of 1,000 signals changes, 1 computed value reads all | 0.0105 | 0.0102 | -3.6% | **0.85, 0.84** | **0.82, 0.82** |
| 1 of 1,000 computed values changes, 1 effect reads all | 0.0244 | 0.0230 | -6.0% | 1.48, 1.48 | 1.37, 1.38 |
| Chain of 1,000 computed values | 0.0433 | 0.0423 | -2.3% | 1.72, 1.73 | 1.69, 1.71 |
| Diamond with 10 levels, 100 changes | 0.1710 | 0.1561 | -8.7% | 1.50, 1.50 | 1.36, 1.40 |
| Same result, 10,000 effects | 0.0012 | 0.0011 | -7.2% | **0.60, 0.62** | **0.53, 0.56** |
| An effect switches between 1,000 sources | 0.0223 | 0.0218 | -2.0% | **0.78, 0.78** | **0.77, 0.77** |
| Read 1 computed value 100,000 times | 0.2935 | 0.2392 | -18.5% | 1.82, 1.82 | 1.48, 1.48 |

No other program disturbed the runs. We repeated the two runs of the new code, because the code changed after the first two. In those, the new code also won 7 cases.

Names for the three numbers of the mode made "Read 1 computed value 100,000 times" 15% slower. V8 reads a constant from another file slowly, and the benchmark runs the source files. The numbers thus have a comment and no names.

## Out of scope

- New recorded results: the user runs `/benchmark` after the merge → not planned
- A new algorithm for chains and diamonds → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Swarupa wins at least 7 of the 13 cases, in two full runs in sequence. | The two runs of the new code (decision 4). A win is a time of at most 0.95 of the fastest other engine. | 7 wins in both runs, and no other program disturbed them. "Results" has the times. |
| No case is more than 5% slower than before. | The median of the 30 processes of each version, from the runs of decision 4. | The largest increase is 0.1%, in "10,000 signals change, no reader". |
| The size stays below the limit of ADR 0008. | `pnpm size` | 5,115 bytes. Before, it had 5,118. |
| Effects and computed values behave the same, except for decisions 2 and 8. | `pnpm check`, `pnpm test:browser` and `pnpm test:package` pass. 100,000 random programs give the same runs, values, errors and sequence (decision 5). `pnpm bench enhancers` ends with equal results of all libraries. A new test in `flush.test.ts` covers decision 8. | 881 unit tests, 2,454 browser tests in Chromium, Firefox and WebKit, and 37 package tests pass. 0 of 100,000 random programs differ. In 100,000 more with decision 2, 2,901 differ, and none crashes. "All libraries passed the check of each case". |
| An effect which waited can leave the memory after its batch. | New test in `signals.test.ts`. It fails if a batch does not remove the connection to the next effect. | "the browser can free the effects that waited for a batch with another one". We saw it fail with this defect. |
| A computed value can follow a chain that is as long as before. | New test in `signals.test.ts` with a first read of 1,000 values. A script also finds the longest chain of both versions. | "the first read of a chain can calculate 1,000 computed values". In the script, the longest first read goes from 1,333 to 1,955 values or more. The longest change stays at 3,821. |
| No error occurs when an `IntersectionObserver` of a test answers in an effect. | New test in `visible.test.ts`. It fails with the defect of the first prototype of #54. | "the function of onVisible can read a signal when an observer answers in an effect". We saw it fail with this defect. |
| The public API does not change. | `pnpm api` | "docs/public-api.md agrees with the code" |
