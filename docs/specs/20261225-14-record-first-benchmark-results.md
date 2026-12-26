> **Superseded in part by [#76](./20261226-76-agree-between-runs.md) and [#79](./20261227-79-record-with-warm-up.md):** decision 4 (two runs must agree in all medians), and decision 7 (new results have new explanations).

# The repo has the first benchmark results

**Status:** implemented. **Issue:** #14
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)

The documentation had no results to show. `benchmarks/results/` now has the raw results of both benchmarks, and this spec explains each case that Swarupa loses.

The user skipped both gates. The agent made decisions 2 to 7, and the user did not approve them. This spec is newer than the results, because `--record` refuses a commit that is not on `main`.

## Decisions

1. **The record waited for [#69](./20261225-69-find-listener-that-stays.md).** With that change, the start of both pages is 2% to 12% faster for all libraries, as [its pull request](https://github.com/RofiSyahrul/swarupa/pull/72) says. The user merged it first.
2. **Rolldown stays at 1.5.1, although 1.6.0 exists.** It bundles the code, and the benchmark does not compare it.
3. **The browser is Chrome 159, the stable version.** Chrome 160 was only an early release for about 1% of the users.
4. **For this record, two runs in sequence agree when all medians of `enhancers` agree, and at most 2 of the 52 of `signals` differ.** The skill has no such exception. Some cases of `signals` have two levels, because each process gets one of two times. A new run thus does not help → #76.
5. **Eight full runs came before the recorded one, and only the last two of them count.** Those two and the recorded run agree in all medians of `enhancers`. In `signals`, one median differed each time. Most earlier runs had slow cases for all libraries, while macOS or other work used the processor. The text below names the earlier runs where it uses them.
6. **A loss is each case in which another column has a lower median, also by 1%.** The text says when the difference is too small to be sure.
7. **The explanations are in this spec and in the pull request.** The page of #20 does not exist yet. The numbers here belong to this record, and the JSON files are the source.

## Design

A CPU profile of each lost case shows where the time goes. "× plain" is the script time of Swarupa divided by the time of plain JavaScript. For the two memory cases, it uses the bytes. The other libraries are in the sequence of the same numbers.

### HTML enhancers: 11 of 12 cases are losses

Plain JavaScript is faster in all 11. It has no signals, no effects and no cleanup for each part. It changes only the elements that it must change.

| Case | × plain | Other faster libraries | Why Swarupa loses |
|---|---|---|---|
| Start 1,000 components | 2.3 | none | Each component gets a scope, a signal, an effect and two listeners with a cleanup. Swarupa also sorts the components into document order. |
| Start a list of 1,000 rows | 8.5 | none | Each row gets a scope, two signals and two effects, and `each()` connects it with its item. Plain JavaScript adds one listener for each row. |
| Update one value, 100 times in sequence | 1.9 | Lit | Each click starts an effect in a microtask, and the effect compares the text before it writes. The script time of Lit is only 1% lower, which is too small to be sure. With layout, it is 11% lower: Lit changes the text node, and Swarupa makes a new one. |
| Update 1,000 values with one event | 1.7 | Lit, only with layout | The event changes 1,000 signals, and each one puts its effect into the waiting list. Swarupa then makes 1,000 new text nodes. In a separate test, a change of the old nodes needed 0.3 ms less layout. This is about half of the 0.6 ms that Lit saves in the layout. |
| Update every tenth row | 5.0 | Catalyst, petite-vue, Lit | The page gives `each()` a new list. `each()` then searches for all 1,000 rows on the page. It reads their keys and places, to find 100 new names. In the profile, this is about 40% of the time → #75. Lit compares the list too, but keeps its rows in memory. Catalyst and petite-vue change the 100 rows directly. |
| Add 1,000 rows | 2.7 | none | `each()` also compares the 1,000 old rows. Each new row gets the same parts as in the start. |
| Remove every tenth row | 4.3 | Catalyst, Lit | `each()` reads all rows from the page, as in the case above → #75. It also runs the cleanups of 100 rows. Lit does not read the page, and Catalyst removes the 100 elements directly. |
| Move the first row to the end | 22 | Catalyst, Lit, Stimulus | Swarupa moves one row, as plain JavaScript does. But it reads all 1,000 rows from the page first. In the profile, this is about 45% of the time → #75. Lit does not read the page. Catalyst and Stimulus move the element directly. |
| Remove 1,000 components | 1.3 | Lit, Catalyst, petite-vue | The removal of the listeners on the document is about half of the time for Swarupa, Lit and Catalyst. Swarupa also stops the scope and the effect of each component, and removes the listener of each button. The others do not remove the listeners of the buttons one by one. |
| Memory of 1,000 components | 9.7 | Catalyst, Lit | A component keeps its scope, its signal, its effect and its cleanups: about 1 KB. Catalyst keeps only one number for each component. Nobody knows the size of each part, so the difference to Lit has no exact cause yet → #51. |
| Memory of 1,000 rows | 8.8 | Catalyst | A row keeps a scope, two signals and two effects with their cleanups: one for the name, and one for the count → #51. |

Swarupa wins "Reverse 1,000 rows", because it uses `moveBefore()`. In Chrome this is faster than `append()`. The code of plain JavaScript is also the smallest: 490 bytes, and 3,018 bytes for Swarupa.

### Signal engines: 8 of 13 cases are losses

The numbers are the time of Swarupa divided by the time of the other engine.

| Case | Faster engines | Why Swarupa loses |
|---|---|---|
| Create 10,000 signals and effects | alien-signals 1.36, Preact Signals 1.04 | Each effect runs through more functions, which set the owner and the current reader. Each effect also gets a function that stops it. Preact Signals was also faster in four earlier runs, by 1.04 to 1.10. |
| Create 10,000 computed values | alien-signals 1.17, Preact Signals 1.08 | Each value has more fields, and its first read goes through the same functions. |
| 1 change starts 10,000 effects | Preact Signals 1.01 | The difference is too small to be sure. In four earlier runs it was 4% to 9%. |
| 1 of 1,000 computed values changes, 1 effect reads all | alien-signals 1.32 | The effect asks each computed value with a function call, until it finds the changed one. alien-signals checks the values in one loop. |
| Chain of 1,000 computed values | alien-signals 1.74, Preact Signals 1.28 | Each value asks the one before it, with several calls for each step. alien-signals checks the chain in one loop. The case has two levels: two of the five processes of Swarupa needed 0.10 to 0.11 ms, and three needed 0.06 to 0.07 ms. |
| Diamond with 10 levels, 100 changes | alien-signals 1.52, Preact Signals 1.26 | The reason is the same as for the chain. |
| Same result, 10,000 effects | Solid 41, Preact Signals 1.16, alien-signals 1.14 | Swarupa puts all 10,000 effects into the waiting list, and then sees that nothing changed. Solid does not start this work → #53. The two others also check each effect, with less work for each one. |
| Read 1 computed value 100,000 times | alien-signals 1.69, Preact Signals 1.50 | Each read has a `try` block, two function calls and a check of the reader. The case has two levels. In four earlier runs, the number for alien-signals was 1.7 two times and 1.4 two times. |

Five cases are wins, and two of them are not certain. In two of four earlier runs, alien-signals won "10,000 signals change, no reader". The lead in "An effect switches between 1,000 sources" was 2% in the recorded run, and 3% to 11% in the earlier ones. The search for more wins is #54.

## Out of scope

- The page that shows the results → #20
- The comparison of all rows after a small change → #75
- A faster start of the components and rows than now → not planned
- The two levels in the signals benchmark → #76
- The memory of a component → #51
- The effects of a computed value that keeps its result → #53
- The other cases of the signals → #54
- A message that names the programs that disturb a run → #74

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The results come from `/benchmark` on the computer of the maintainer. | The steps of the skill. Two runs in sequence agree, and the recorded run agrees with the last one. | The last two runs before the record: "All 154 medians agree" for `enhancers`, and "1 of 52 medians differs" for `signals`. The recorded run against the last one gave the same two results. The MacBook Pro of the maintainer has an Apple M2, and used its power supply. |
| They have the versions, the browser, the computer and the date. | Read both files. They also have no name of the computer or the user. | Both files have the date 2026-12-25, the commit `50270f8` of `main`, the versions of all packages, "Apple M2", 8 cores and 8 GB. `enhancers.json` has Chrome 159.0.8154.113, and `signals.json` has Node 24.22.2. A search for the names found nothing. No number is missing or impossible. |
| A text explains each case that Swarupa loses. | A script finds each case with a lower median in another column. Each one has a row in "Design". | The script found 19 losses: 11 of `enhancers` and 8 of `signals`. Each one has a row, and each row names all faster libraries. |
