# Many components start faster

**Status:** planned. **Issue:** #49
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md), [0003](../adr/0003-find-elements-with-selectors.md)
**Supersedes:** [#11](./20261225-11-compare-signal-engines.md) "Out of scope", the line about a faster Swarupa

A page with 1,000 components spent much of its start on two small operations. They put the components into document order, and copied the found elements. Now both do less work, with the same results.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **The sort asks the later element if the other one comes before it.** Chrome walks from the element in the argument through its next siblings. From the earlier element, it finds the later one quickly.
2. **Swarupa still sorts each batch.** ADR 0002 requires the document order, and two scripts or tags can add components in a different order.
3. **The order is the best for components that come in document order.** This is the usual case. Components that come in the reverse order need more time than before in Chrome.
4. **`get()` and `query()` count the elements in the list of the browser.** Only `queryAll()` makes an array, because its result is an array.
5. **A comment in the code gives the reason for the direction, and no test protects it.** Both directions give the same order, and no check judges the time.
6. **The line in #11 changes only for this case.** Each other loss needs its own issue.

## Out of scope

- The memory of a component → #51
- The move of one row → #50
- The recorded results of the benchmark → #14
- A sort without `compareDocumentPosition()` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Components still start in document order. A parent starts before its children. | A unit test, and a test in three browsers: components of two tags, nested, that come on the page in a different order. | |
| `get()` and `query()` find the same elements, and give the same errors. | `queries.test.ts` passes without a change of its old tests. | |
| The spec has the time of "Start 1,000 components" before and after, from full runs on the same computer. No check judges the time. | `pnpm bench enhancers` on `origin/main` and on the branch. | |
| The spec has the size before and after. | `pnpm size` on `origin/main` and on the branch. | |
