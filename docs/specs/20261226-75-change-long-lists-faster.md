# A small change of a long list needs less work

**Status:** planned. **Issue:** #75
**ADRs:** [0005](../adr/0005-lists-use-server-rows.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)

When a list changed, `each()` read the key of each row on the page, also when only a few rows changed. This was the largest part of the comparison. Now `each()` counts the elements with a key first, and reads the keys only when the page has an element that is not a row.

The user skipped both gates. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **The library changes, in this issue.** The change is only in `each.ts`, and adds less than 1% of the size limit.
2. **`each()` reads the keys on the page only if the page has more elements with a key than rows.** Such an element can be a row from the server or an element of other code. The first run thus still reads all keys.
3. **`each()` counts only the rows whose element is still in the list.** Other code can replace the element of a row. The number on the page is then the same, but `each()` must still remove the new element.
4. **The elements of the rows that leave go away after all their cleanups, as before.** A cleanup of one row can thus still find the elements of the others.
5. **`each()` keeps no copy of the sequence in memory, as Lit does.** It still looks at the next element of each row, so it corrects a change by other code.
6. **A test counts the reads of the keys, and no test measures the time.**

## Out of scope

- The recorded results of the benchmark, which change only through `/benchmark` → not planned
- A comparison in memory, as in Lit → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text has the parts of the comparison, with the time of each one: the search for the rows on the page, the map of the keys, the check of the places and the new items. | "Design" has a table from the benchmark pages, with a clock between the parts. | |
| It names each possible change, with its measured effect on all row cases and on the size. | "Design" has a table with each change, all six row cases and the size. | |
| It recommends to change the library or to keep it. A larger change gets its own issue. | Decisions 1 and 5. | |
| Each proposed change keeps the rules of ADR 0005 and the focus of the rows. | The old tests of `each()` pass without a change, also in three browsers. New unit tests: other code replaces, adds and removes rows. By hand: the old and the new code run the same random changes. | |
