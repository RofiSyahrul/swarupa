# The recorded results come from the benchmark with the warm-up

**Status:** implemented. **Issue:** #79
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#14](./20261225-14-record-first-benchmark-results.md) decision 7

The old results of the signals benchmark had no warm-up, so V8 still compiled the code during the rounds. `benchmarks/results/` now has new results of both benchmarks. This spec explains each case that Swarupa loses in them.

The user skipped both gates, and confirmed only that the computer was ready for the runs. The agent made all these decisions, and the user did not approve them. The commit of this spec is newer than the results, because `--record` refuses a commit that is not on `main`.

## Decisions

1. **The record has both benchmarks.** `/benchmark` always records both, and [#86](./20261226-86-spread-enhancer-rounds.md) left the new results of `enhancers` to this issue.
2. **Rolldown stays at 1.5.1, although 1.6.0 exists.** It bundles the code, and the benchmark does not compare it. #14 did the same.
3. **The browser is Chrome 159, the stable version.** Chrome 160 was only an early release for less than 1% of the users.
4. **A loss is each case in which another column has a lower median, also by 1%.** For `enhancers`, this is the script time, or the time with layout. The text says when the difference is too small to be sure.
5. **The explanations are in this spec, and replace the ones of #14.** The page of #20 does not exist yet. The JSON files are the source of the numbers.
6. **For the signals, the text gives the measured part of a cause, or says that nobody measured it.** The causes in #14 came only from profiles. A test with changed copies of the code shows that some of them are small.
7. **For `enhancers`, the causes come from the code, and from the measurements of #14 and #75.** This issue did not measure their parts again.
8. **Three full runs exist: run 1, run 2 and the recorded run.** No other program disturbed them. Only the recorded run is in the repo.

## Design

### The changes since the last record

- **Signals: 16 of 52 medians differ.** Of these, 14 are lower and 2 are higher. The code of the signals, Node and the engines are the same as before. The cause is the measurement: 500 rounds after a warm-up of 500, and not the first 100 rounds.
- **Swarupa is slower in two of them:** "1 change starts 10,000 effects" (0.254 to 0.301 ms) and "Same result, 10,000 effects" (0.149 to 0.180 ms). It is also slower in "Stop 10,000 effects" (0.093 to 0.112 ms), but the change is just below the limit of `pnpm bench:compare`.
- **The first rounds were faster than the later ones.** A test timed 1,000 rounds in each of 9 processes, with the same code. The table has its medians in ms.
- **"Same result, 10,000 effects" also has two levels after the warm-up.** In the recorded run, 6 of the 15 processes of Swarupa are near 0.158 ms, and 9 are near 0.180 ms. The median can thus change its level, but Swarupa loses at both.

| Case, for Swarupa | Rounds 1 to 100 | Rounds 501 to 1,000 |
|---|---|---|
| 1 change starts 10,000 effects | 0.251 | 0.297 |
| Same result, 10,000 effects | 0.151 | 0.182 |
| Stop 10,000 effects | 0.097 | 0.116 |

- **HTML enhancers: 4 of 154 medians differ.** All are of Swarupa, and 11% to 17% lower: "Update every tenth row", "Remove every tenth row", and two medians of "Move the first row to the end". The cause is the faster `each()` of [#75](./20261226-75-change-long-lists-faster.md). It also added 20 bytes to the size.
- **The list of the lost cases is the same:** 8 of 13 and 11 of 12. Two signal cases have one more faster engine. In "1 change starts 10,000 effects", it is alien-signals, and the loss is now certain. In "1 of 1,000 computed values changes, 1 effect reads all", it is Preact Signals.

### Signal engines: 8 of 13 cases are losses

The numbers are the time of Swarupa divided by the time of the other engine. The measured parts come from changed copies of Swarupa, with 9 processes for each case. The table uses two of them more than one time:

- **Without `runWith()`:** a run of an effect or a computed value does not set the owner of its cleanups. It also does not set the mark that makes `flush()` an error, and has one `try` block and one call less.
- **Without the `try` block of a read:** a reader does not remember a failed read of a computed value.

The copies lose behavior of the library, so they are not proposals.

| Case | Faster engines | Why Swarupa loses |
|---|---|---|
| Create 10,000 signals and effects | alien-signals 1.51, Preact Signals 1.14 | Each effect runs through `runWith()`, and gets a function that stops it. Without `runWith()`, the time is 8% lower. Without the function, it is 2% lower. Nobody measured the rest. |
| Create 10,000 computed values | alien-signals 1.22, Preact Signals 1.13 | The first read of each value has `runWith()` and a `try` block. Without both, the time is 9% lower. Without only one of them, it is not lower. Nobody measured the rest. |
| 1 change starts 10,000 effects | Preact Signals 1.12, alien-signals 1.10 | Each effect runs through `runWith()`. Without it, the time is 10% lower, which is almost the full loss. |
| 1 of 1,000 computed values changes, 1 effect reads all | alien-signals 1.48, Preact Signals 1.02 | The effect calls a function of each computed value to find the changed one. alien-signals reads a flag of each value in one loop. A copy that also reads a flag was 8% faster. The effect then reads all 1,000 values again. Without `runWith()` and `try`, the time is 3% lower. Nobody measured the rest. The difference to Preact Signals is too small to be sure. |
| Chain of 1,000 computed values | alien-signals 1.92, Preact Signals 1.25 | Each value asks the one before it, with several calls for each step. alien-signals checks the chain in one loop. Without `runWith()` and `try`, the time is 11% lower. Nobody measured the rest. |
| Diamond with 10 levels, 100 changes | alien-signals 1.62, Preact Signals 1.31 | The check is the same as in the chain. Without `runWith()` and `try`, the time is only 4% lower. Nobody measured the rest. |
| Same result, 10,000 effects | Solid 94, Preact Signals 1.35, alien-signals 1.33 | Swarupa puts all 10,000 effects into the waiting list, and then sees that nothing changed. Solid does not start this work → #53. The two others also check each effect. Nobody measured why their check is faster. |
| Read 1 computed value 100,000 times | alien-signals 2.01, Preact Signals 1.27 | Each read has a `try` block. Without it, the time is 10% lower, which is about half of the loss to Preact Signals. Nobody measured the rest. |

Swarupa wins five cases. In four of them, it is at least 12% faster than the next engine in all three runs. The fifth, "10,000 signals change, 1 effect each", is not certain. There, alien-signals was 3% faster in run 1, and 1% slower in the two others. Swarupa has two levels in this case. The search for more wins is #54.

### HTML enhancers: 11 of 12 cases are losses

"× plain" is the script time of Swarupa divided by the time of plain JavaScript. For the two memory cases, it uses the bytes. Plain JavaScript wins all 11. It has no signals, no effects and no cleanup for each part, and changes only the elements that it must change.

| Case | × plain | Other faster libraries | Why Swarupa loses |
|---|---|---|---|
| Start 1,000 components | 2.3 | none | Each component gets a scope, a signal, an effect and two listeners with a cleanup. Swarupa also sorts the components into document order. |
| Start a list of 1,000 rows | 8.5 | none | Each row gets a scope, two signals and two effects, and `each()` connects it with its item. Plain JavaScript adds one listener for each row. |
| Update one value, 100 times in sequence | 1.9 | Lit; Catalyst only with layout | Each click starts an effect in a microtask, and the effect compares the text before it writes. With layout, Lit is 10% faster: it changes the text node, and Swarupa makes a new one. The script time of Lit and the time of Catalyst are only 1% lower, which is too small to be sure. |
| Update 1,000 values with one event | 1.8 | Lit, only with layout | The event changes 1,000 signals, and each one puts its effect into the waiting list. Swarupa then makes 1,000 new text nodes. In a separate test of #14, a change of the old nodes needed 0.3 ms less layout. |
| Update every tenth row | 4.1 | Catalyst, petite-vue, Lit | `each()` gets a new list, and compares all 1,000 rows with the page. Catalyst and petite-vue change the 100 rows directly. The script time of Lit is only 1% lower, which is too small to be sure. |
| Add 1,000 rows | 2.7 | none | `each()` also compares the 1,000 old rows. Each new row gets the same parts as in the start. |
| Remove every tenth row | 3.7 | Catalyst, Lit | `each()` compares all rows with the page, and runs the cleanups of 100 rows. Lit does not search the page, and Catalyst removes the 100 elements directly. |
| Move the first row to the end | 19 | Catalyst, Lit, Stimulus | Swarupa moves one row, as plain JavaScript does, but compares all 1,000 rows first. Without the search on the page, #75 measured 0.2 ms less. Catalyst and Stimulus move the element directly. The script time of Stimulus is only 3% lower, and was equal in runs 1 and 2. |
| Remove 1,000 components | 1.4 | Lit, Catalyst, petite-vue | In the profile of #14, the removal of the listeners on the document was about half of the time for Swarupa, Lit and Catalyst. Swarupa also stops the scope and the effect of each component, and removes the listener of each button. The others do not remove the listeners of the buttons one by one. |
| Memory of 1,000 components | 9.7 | Catalyst, Lit | A component keeps its scope, its signal, its effect and its cleanups: about 1 KB. Catalyst keeps only one number for each component. The size of each part is unknown → #51. |
| Memory of 1,000 rows | 8.8 | Catalyst | A row keeps a scope, two signals and two effects with their cleanups → #51. |

Swarupa wins "Reverse 1,000 rows", because it uses `moveBefore()`. The code of plain JavaScript is also the smallest: 490 bytes, and 3,038 bytes for Swarupa.

## Out of scope

- The page that shows the results → #20
- The effects of a computed value that keeps its result → #53
- The other cases of the signals, and the parts of their losses that nobody measured → #54
- The memory of a component → #51
- A list that does not search the page → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The results come from `/benchmark` on the computer of the maintainer, after the merge of #76. | The steps of the skill. Both files have a commit of `main` that contains #76. | The user confirmed that the computer was ready. No program used 50% or more of one core in the three runs. Both files have the date 2026-12-26 (UTC), "Apple M2" and the commit `9ffad81`, which is on `main` after #76 (`2593259`). They have no name of the computer or the user, and no missing or impossible number. |
| Two full runs in sequence agree in all medians. | `pnpm bench` two times, and `pnpm bench:compare` for each benchmark. The recorded run gets the same check against the second one. | Run 1 and run 2: "All 52 medians agree" for `signals`, and "All 154 medians agree" for `enhancers`. The recorded run against run 2 gave the same two results. |
| A text explains each case that Swarupa loses. | A script finds each case with a lower median in another column. Each one has a row in "Design", with all faster libraries. | The script found 19 losses: 8 of `signals` and 11 of `enhancers`. Each one has a row with the correct libraries and ratios. The check failed when a row had one library less. |
