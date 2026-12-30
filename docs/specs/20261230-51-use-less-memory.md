# A component needs less memory

**Status:** implemented. **Issue:** #51
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)

In the benchmark, one component needs about 1 KB of JavaScript memory, and nobody knew why. Heap snapshots now show each object. A part of the memory was not necessary. Four small changes remove it, without a change of the API.

## Decisions

1. **The library changes, because the changes are small and the API stays the same.** The investigation in "Design" has the numbers.
2. **The gain is small on a normal page.** A page with 50 components saves about 16 KB. More bytes of code for less memory are thus not planned.
3. **A scope is an object of a class, and all scopes share its methods.** Before, each scope had three functions of its own.
4. **The job of a component in the queue is also its scope.** One object replaces two objects and two functions.
5. **A list of cleanups can have a function, or an object with `dispose()`.** An effect, a computed value and a scope go into the list themselves. `onCleanup()` still takes only a function.
6. **`effect()` makes its stop function before the first run, as before.** After the run, the function is in another place in the memory. "Stop 10,000 effects" was then 6% slower.
7. **`on()` keeps a list only if it got a list.** It copies this list, so a later change by the caller does not matter. Most calls have one type.
8. **The listener of `on()` stays a function.** One object for the listener and its removal saves 126 bytes more for each component. But it needs 65 bytes more code, and the library is near its limit of 5,120 bytes.
9. **The page with the benchmarks says why Lit needs less memory than Swarupa.** The page explains this for Catalyst already, but for Lit it said: "We do not know yet". The other text there stays. New results come after #53, because a record needs a commit of `main`.

## Design

**Method.** A script used the page of "Memory of 1,000 components" and "Memory of 1,000 rows" in Chrome 159. It compared a heap snapshot before the start with one after it. It gave each new object a name from its properties, its owner or its line in the code. Objects of the DOM do not count, as in the benchmark.

**The objects before the change.** The numbers are bytes. About 128 KB of the 1,094 KB is compiled code. It does not grow with the number of components. About 40 bytes for each component are in the number of the benchmark, but not in the snapshot.

| Part | One component | One row |
|---|---|---|
| `on()`: the listener, the function that removes it, and the list of its event types | 240, for two calls | 120 |
| The effect of `bindText()`: the effect, its link, the function that stops it, and the binding | 184 | 368, for two |
| The scope: an object with three functions | 128 | 128 |
| The list of cleanups: V8 makes 17 places for the first cleanup | 120 | 120 |
| The place in the queue: an object with two functions | 100 | 0 |
| The signals | 28 | 56 |
| The functions of the component itself | 124 | 124 |
| The place in `each()` | 0 | about 38 |
| **Sum** | **924** | **about 954** |

**The possible changes.** The numbers are bytes. They come from prototypes that pass all unit tests. Each line includes the lines before it, except the last one. The sizes +81 and +146 are from `main` at `5440100`, which has 4,661 bytes. The others are from `0741742`, with 4,449 bytes. No change touches the API.

| Change | One component | One row | Size |
|---|---|---|---|
| Before | 1,094 | 1,134 | 0 |
| Decision 3 | 940 | 994 | +15 |
| Decision 4 | 865 | 993 | +38 |
| Decision 5 | 819 | 894 | +63 |
| Decision 7 | 763 | 866 | +81 |
| One object for the listener of `on()` and its removal | 637 | 807 | +146 |
| Only with decisions 3 and 4: the cleanups are a linked list | 839 | 961 | +58 |
| **This change** | **763** | **868** | **+97** |

The full change has 16 bytes more code than the prototype, because of an error in the prototype. There, the function that stops `bindInput()` kept the input in memory after its removal. The correction needs 21 bytes.

**The other libraries.** Lit needs 860 bytes for a component and 1,221 for a row. It keeps the parts of its template, but no scope and no function that removes a listener. Catalyst needs 193 and 175, and only 33 of these are objects of the component. It keeps no signal, effect or cleanup. All its buttons share one function, which reads an attribute of the button at each click.

**The times.** Each number is the change from `main`, with all rounds of both runs together. Less than 0% is faster.

| Case | Change |
|---|---|
| Start 1,000 components | -5.5% |
| Start a list of 1,000 rows | -10.4% |
| The other eight cases of the enhancers | -6.8% to -0.5% |
| The 13 cases of the signals | -1.8% to +0.5% |

**The folder of the code changes the time of one case.** "Create 10,000 signals and effects" needs 0.485 ms in one folder and 0.510 ms in another, with the same code. This is also true for `main`. We do not know why. In the first runs, each version had its own folder, and this case was 5.1% slower. So each version then ran in both folders, with 30 processes in each. The table has the result of all 60. The enhancers did not run with changed folders. Catalyst, which has the same code in both, differs there by at most 1.5%. In one folder alone, "Chain of 1,000 computed values" was 6% slower, and in the other one 10% faster.

## Out of scope

- One object for the listener of `on()` and its removal → not planned
- A linked list of cleanups: it saves about 30 bytes, and needs 20 bytes of code → not planned
- The effects of a computed value that keeps its result → #53
- The memory of the DOM → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text has the objects that use the memory of one component and one row, with their sizes from a heap snapshot. | "The objects before the change". The sum agrees with the snapshot, and the snapshot with the number of the benchmark. | The sums are 924 and about 954 bytes. With the compiled code and the 40 bytes that the snapshot does not have, they give about the 1,094 and 1,134 bytes of the benchmark. |
| It names each possible change, with its effect on the memory, the size and the API. | "The possible changes". | The table has six changes, and says that none touches the API. |
| It recommends to change the library or to keep it. | Decisions 1 and 2. | Decision 1 changes the library. Decision 2 has the limit. |
| "Memory of 1,000 components" is at least 20% lower than before, and "Memory of 1,000 rows" at least 15% lower. | `pnpm bench enhancers` two times on `main` and two times on the branch. | Component: 1,094 → 763 KB, 30% lower. Row: 1,135 → 868 KB, 24% lower. The two runs of each version differ by at most 0.1%. |
| "Start 1,000 components" and "Start a list of 1,000 rows" are at most 5% slower. No case of the signals benchmark is more than 5% slower. | The same runs, and `pnpm bench signals` in the same sequence. No check judges the time. | "The times": both starts are faster, and no signals case is more than 0.5% slower. No run had a disturbance from another program. |
| The public API does not change, and all existing tests of behavior pass. The spec has the size before and after. | `pnpm api`, `pnpm test`, `pnpm test:browser`, `pnpm test:package` and `pnpm size`. New unit test: `on()` removes its listeners after the caller changed its list of types. | `pnpm api` finds no change. 759 unit tests, 2,415 browser tests and 34 package tests pass. 3 browser tests do not run in WebKit, as before. The size is 4,843 → 4,940 bytes. New tests: "on removes all its listeners, also when the caller changes the list of events later" and "the function that stops bindInput does not keep the input in memory". |
