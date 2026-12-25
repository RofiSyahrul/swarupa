# Many components start faster

**Status:** implemented. **Issue:** #49
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md), [0003](../adr/0003-find-elements-with-selectors.md)
**Supersedes:** [#11](./20261225-11-compare-signal-engines.md) "Out of scope", the line about a faster Swarupa

A page with 1,000 components spent much of its start on two small operations. They put the components into document order, and copied the found elements. Now both do less work, with the same results.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **The sort calls `compareDocumentPosition()` on the second element, with the first one as the argument.** Chrome walks from the argument back through its siblings. For components in document order, the sort of Chrome gives the later one first. The walk from there finds the earlier one after few steps.
2. **Swarupa still sorts each batch.** ADR 0002 requires the document order, and two scripts or tags can add components in a different order.
3. **This direction is the best for components that come in document order.** This is the usual case. The reverse order is now the slow one in Chrome: the sort of 1,000 siblings needs 1.3 ms, and needed 0.1 ms before. Firefox and WebKit showed no clear difference.
4. **`get()` and `query()` count the elements in the list of the browser.** Only `queryAll()` makes an array, because its result is an array.
5. **A comment in the code gives the reason for the direction, and no test protects it.** Both directions give the same order. No check judges the time.
6. **The line in #11 changes only for this case.** Each other loss needs its own issue.

## Out of scope

- The memory of a component → #51
- The move of one row → #50
- The recorded results of the benchmark → #14
- A sort without `compareDocumentPosition()` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Components still start in document order. A parent starts before its children. | A unit test, and a test in three browsers: components of two tags, nested, that come on the page in a different order. | `define.test.ts`: "components that are added together set up in document order". `components.test.ts` in Chromium, Firefox and WebKit: "components that come on the page in a mixed order start in document order". Both failed when the comparison had the wrong constant. |
| `get()` and `query()` find the same elements, and give the same errors. | `queries.test.ts` passes without a change of its old tests. | The five tests of `queries.test.ts` pass, and the file did not change. `pnpm test:package` passes too. |
| The spec has the time of "Start 1,000 components" before and after, from full runs on the same computer. No check judges the time. | `pnpm bench enhancers` on `origin/main` and on the branch. | The median script time was 9.92 ms and 10.87 ms before, and 6.07 ms and 6.39 ms after. These are four full runs in Chrome 159 on an Apple M2, in the sequence before, after, before, after. Other programs also used the computer. Plain JavaScript needed 2.59 to 2.85 ms. No code compares a time with a limit. |
| The spec has the size before and after. | `pnpm size` on `origin/main` and on the branch. | 3,789 bytes before, and 3,785 bytes after. |
