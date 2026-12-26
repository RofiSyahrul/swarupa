# A small change of a long list needs less work

**Status:** implemented. **Issue:** #75
**ADRs:** [0005](../adr/0005-lists-use-server-rows.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)

When a list changed, `each()` read the key of each row on the page, also when only a few rows changed. For a small change, this was the largest part of the comparison. Now `each()` reads a key only from an element that is not a row yet. A small change of 1,000 rows needs 0.2 to 0.3 ms less.

The user skipped both gates. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **The library changes, in this issue.** The change is two new lines and one changed line in `each.ts`, for 18 bytes. The script time of "Update every tenth row" is 17% to 18% lower, and of "Move the first row to the end" 19% to 21%.
2. **`each()` still searches for the elements on the page in each run.** It knows the key of each row that started, and reads only the keys of the other elements. It thus still corrects a change by other code. One result is different: when other code changes the key of a row that started, the row now keeps its element in the list. Before, `each()` removed the element and put it back, or gave it to two rows.
3. **"Add 1,000 rows" can have 3% to 4% more script time.** The new map of the elements also costs time. With layout, the difference is less than 1%.
4. **The faster forms are not worth their price.** The count of the elements gains 0.03 to 0.06 ms more, for 40 bytes more. The forms without the search, and with a sequence in memory, do not correct each change by other code.
5. **Swarupa still loses "Update every tenth row", "Remove every tenth row" and "Move the first row to the end" to Lit and plain JavaScript.** The distance to Lit is now 0.06 to 0.07 ms in "Update every tenth row".
6. **A test counts the reads of the keys, and no test measures the time.**

## Design

All times are median script times in ms: 25 rounds in Chrome 159 on an Apple M2, in the pages of `pnpm bench enhancers`. Each cell has two full runs. Other programs also used the computer, so compare only the rows of one table.

### The parts of the comparison, before

A clock between the parts gives these times. It adds up to 0.4 ms to the full time.

| Part | Start a list | Update every tenth | Add 1,000 | Remove every tenth | Reverse | Move the first to the end |
|---|---|---|---|---|---|---|
| The call of `items()`, and the map of the new keys | 0.32, 0.30 | 0.12, 0.12 | 0.31, 0.30 | 0.11, 0.11 | 0.12, 0.12 | 0.11, 0.12 |
| The rows that leave, with their cleanups | 0.07, 0.06 | 0.12, 0.10 | 0.13, 0.12 | 0.31, 0.35 | 0.10, 0.11 | 0.10, 0.11 |
| The search for the rows on the page | 0.05, 0.04 | 0.07, 0.05 | 0.06, 0.05 | 0.05, 0.05 | 0.05, 0.05 | 0.05, 0.05 |
| The keys of these rows, and the removal of other elements | 0.53, 0.50 | 0.49, 0.43 | 0.47, 0.43 | 0.69, 0.74 | 0.44, 0.45 | 0.44, 0.46 |
| The check of the places, the moves, and the copies of the template | 0.21, 0.19 | 0.15, 0.12 | 1.80, 1.66 | 0.12, 0.12 | 0.88, 0.87 | 0.31, 0.33 |
| The new items of the old rows | 0.07, 0.07 | 0.16, 0.15 | 0.19, 0.18 | 0.10, 0.10 | 0.12, 0.12 | 0.12, 0.12 |
| The setups of the new rows | 3.19, 2.92 | 0.00, 0.00 | 2.06, 1.95 | 0.00, 0.00 | 0.00, 0.00 | 0.00, 0.00 |
| All script time, with the clock | 5.04, 4.67 | 1.54, 1.31 | 5.23, 4.82 | 1.53, 1.65 | 1.79, 1.81 | 1.22, 1.30 |

The search itself is fast. The slow part is the work for each element that it finds: 0.4 to 0.5 ms. That is about a third of the time of an update or a move. In "Remove every tenth row", this part also removes 100 elements.

### The possible changes

The size is the growth of the 4,210 bytes of the full library.

| Change | Bytes | Start a list | Update every tenth | Add 1,000 | Remove every tenth | Reverse | Move the first to the end |
|---|---|---|---|---|---|---|---|
| No change | 0 | 4.78, 4.63 | 1.43, 1.25 | 4.88, 4.51 | 1.50, 1.62 | 1.73, 1.78 | 1.15, 1.21 |
| **Do not read the keys of the rows that started** (first form) | 20 | 4.90, 4.62 | 1.17, 1.01 | 4.99, 4.62 | 1.30, 1.42 | 1.51, 1.54 | 0.92, 0.97 |
| Count the elements first, and read the keys only if there are too many | 58 | 4.89, 4.68 | 1.11, 0.97 | 4.93, 4.56 | 1.25, 1.37 | 1.48, 1.49 | 0.88, 0.91 |
| No search: remove other elements only where a row is not in its place | 94 | 4.80, 4.58 | 0.88, 0.75 | 4.80, 4.50 | 1.01, 1.11 | 1.38, 1.39 | 0.69, 0.75 |
| Keep the sequence in memory, as Lit does | 369 | 4.88, 4.73 | 1.12, 0.98 | 4.74, 4.38 | 1.22, 1.33 | 1.64, 1.66 | 0.78, 0.83 |
| `getAttribute('data-key')` in place of `dataset.key` | 2 | 4.78, 4.60 | 1.37, 1.18 | 4.83, 4.51 | 1.41, 1.53 | 1.62, 1.68 | 1.07, 1.11 |
| `list.children` in place of the search, with the two other small changes of this table | 16 | 4.77, 4.57 | 1.37, 1.18 | 4.82, 4.51 | 1.43, 1.53 | 1.67, 1.72 | 1.05, 1.14 |
| Look at the second next element only when the next one is wrong, and list the keys only for a move | 7 | 4.87, 4.68 | 1.44, 1.22 | 4.78, 4.53 | 1.47, 1.60 | 1.71, 1.75 | 1.13, 1.19 |

### The final code

It is the shortest form of the change in bold.

| Code | Start a list | Update every tenth | Add 1,000 | Remove every tenth | Reverse | Move the first to the end |
|---|---|---|---|---|---|---|
| Before | 4.83, 5.12 | 1.46, 1.38 | 4.96, 5.01 | 1.72, 1.61 | 1.98, 1.75 | 1.26, 1.26 |
| After | 4.83, 4.95 | 1.20, 1.14 | 5.18, 5.16 | 1.51, 1.44 | 1.72, 1.60 | 1.02, 0.99 |
| Lit | 11.67, 11.58 | 1.13, 1.08 | 11.10, 11.21 | 1.28, 1.18 | 4.56, 4.39 | 0.62, 0.61 |
| Plain JavaScript | 0.61, 0.59 | 0.34, 0.29 | 1.86, 1.84 | 0.44, 0.38 | 5.16, 4.96 | 0.05, 0.06 |
| Before, with layout | 4.84, 5.14 | 2.74, 2.46 | 19.11, 19.02 | 2.22, 1.96 | 17.59, 16.70 | 1.73, 1.75 |
| After, with layout | 4.84, 4.96 | 2.44, 2.21 | 19.27, 19.16 | 1.99, 1.84 | 17.29, 16.87 | 1.51, 1.43 |

## Out of scope

- A sequence in memory, as in Lit → not planned
- The test of the forward button, which failed one time in Firefox → #80
- New recorded results, which only `/benchmark` makes → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text has the parts of the comparison, with the time of each one: the search for the rows on the page, the map of the keys, the check of the places and the new items. | "Design" has a table from the benchmark pages, with a clock between the parts. | "The parts of the comparison, before" has seven parts for six cases, from two full runs. |
| It names each possible change, with its measured effect on all row cases and on the size. | "Design" has a table with each change, all six row cases and the size. | "The possible changes" has seven changes, and "The final code" has the times of the code in this pull request. `pnpm size` gave each size: 4,210 bytes before, and 4,228 after. |
| It recommends to change the library or to keep it. A larger change gets its own issue. | Decisions 1 and 4. | The recommendation is the small change, which is in this pull request. No larger change is worth an issue. |
| Each proposed change keeps the rules of ADR 0005 and the focus of the rows. | The old tests of `each()` pass without a change, also in three browsers. New unit tests: other code replaces and adds rows, and a cleanup changes the page. By hand: the old and the new code run the same random changes. | The old tests did not change. The three browsers pass all 366 browser tests, with the focus tests of `lists.test.ts`, and the 32 package tests pass. `each.test.ts` has nine new tests. Two of them fail with the source of `main`: "each does not read the keys of the rows that started" and "each row keeps its own element when other code changes the key of one". In Chrome, 80,000 random programs gave the same elements, sequence, moves and cleanups as `origin/main`, with and without `moveBefore()`. In half of them, other code and cleanups also changed the page, but not the text of a key. An incorrect earlier version failed 15,014 of 20,000 programs in this check. |
