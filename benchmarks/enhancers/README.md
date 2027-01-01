# How the benchmark measures HTML enhancers

This benchmark compares libraries that add behavior to HTML from the server. It runs in the installed Chrome. [ADR 0011](../../docs/adr/0011-honest-benchmarks.md) has the rules for the results.

```sh
pnpm bench enhancers           # A full run: 25 rounds, about 8 minutes on a quiet Apple M2
pnpm bench enhancers --quick   # Only checks that all cases work
```

## The pages

- **Counters:** 1,000 components. Each one has a button and a count. A click adds 1, and an event of the document adds 1 to all.
- **Rows:** a list with 1,000 rows. Each row has a name, a button and a count.

Each counter has its own listener on the document. Chrome needs more time for each listener when one target has many. This is a large part of the start of the counters. Stimulus is an exception: it has one listener on the document for all counters.

The counts begin with the numbers in the HTML.

## The HTML of each library

All libraries start from the same elements, classes and text. Each library adds its own attributes. The design of four libraries needs a larger change:

| Library | The difference |
|---|---|
| `alpine` | The list has only the template of a row. `x-for` always makes new rows, and does not use the rows from the server. |
| `catalyst` | Each row has an inner element `list-row`, because an action works only in a custom element. |
| `lit` | The content of each element is in a shadow root, as the documentation of Lit recommends. Each row has an inner element `list-row`, which has the class `row`. There is no template, because the code has it. |
| `petite-vue` | The list has only the template of a row, because `v-for` works as `x-for` does. One `div` is around all counters, because 1,000 separate regions make the removal much slower. |

The lists of Alpine and petite-vue have no rows from the server. Until the script runs, a visitor sees no row with Alpine, and one empty row with petite-vue. "Start a list" and "Memory of 1,000 rows" have the cost of the new rows.

The server package `@lit-labs/ssr` is experimental. Its API can change. Without it, Lit makes all content in the browser.

`html.test.ts` compares the HTML of each library with the shared HTML.

## The cases

| Case | What it measures |
|---|---|
| **Start 1,000 components** | The library adds its behavior to the counters on the page. |
| **Start a list of 1,000 rows** | The library connects the data with the rows on the page, and starts each row. |
| **Update one value, 100 times in sequence** | A click on 100 counters. Each click waits until the page shows the previous one. |
| **Update 1,000 values with one event** | One event of the document changes all counters. |
| **Update every tenth row** | 100 names change. |
| **Add 1,000 rows** | The new rows come after the 1,000 rows on the page, and each one starts. |
| **Remove every tenth row** | 100 rows go away. |
| **Reverse 1,000 rows** | All rows get a new position. |
| **Move the first row to the end** | One row gets a new position. A library can move that row, or all the others. |
| **Remove 1,000 components** | The counters leave the page, and the library undoes their work. |
| **Memory of 1,000 components** | The growth of the JavaScript memory when the counters start. |
| **Memory of 1,000 rows** | The growth of the JavaScript memory when the list starts. |

## The size

A visitor gets this code for the same work. It has the components of both pages, and the library code that they use. It is one bundle for each library, minified, with gzip. The code of the runner does not count.

- **Plain JavaScript** shows the size of the components without a library.
- **This helps small functions.** A bundler removes the functions of Swarupa that no component uses. It cannot remove unused parts of Alpine, Stimulus or petite-vue. A page that uses more functions has a smaller difference.
- **The attributes do not count.** Alpine, petite-vue, Stimulus and Catalyst have a part of their behavior in the HTML.
- **Lit has more than its core.** The size has `repeat`, and the code that uses the HTML from the server.

## A round

1. Chrome opens a new page, with the HTML and the minified code of one library.
2. The runner prepares the case and collects the garbage. For example, it starts the list before it reverses the rows.
3. The clock starts, and the case runs.
4. The **script time** ends when the microtasks are complete. The **total time** also has the style and the layout that follow.
5. The runner compares the page with the expected result. If the counters left the page, no listener for their event can stay on the document or the window. The runner asks Chrome for these listeners.
6. The runner clicks each button, sends the event, and compares the page again.
7. The runner waits for a later task, because an error can come late. A library can also write its error to the console.

Each turn measures all cases and libraries one time. If another program works for a short time, it thus changes only a few rounds of each case. The sequence of the libraries changes: each turn starts with another library.

The result is the median of all rounds, and the JSON file has each round. A failed check or an error in the page stops the run, and the command writes no file.

Before and after each case of a turn, a full run also reads how much processor time the other programs on the computer used. At the end, it prints each one that used 50% or more of one core, as the median of all turns of a case. A program that works for a short time is thus not in the list, also when it uses all cores. The names are only in the terminal, and not in the JSON file. The run does not see the work of a process in the turn in which it ends.

A memory case has no clock. It collects the garbage before and after the start, and compares the used JavaScript memory.

## Slow rounds

On a quiet computer, a round can still be slow. Two kinds can change a median. To tell them apart, compare the `rounds` of the libraries in the JSON file. The same index is the same turn.

| | All libraries are slow in the same turns | Only plain JavaScript is slow |
|---|---|---|
| Case | Seen in all cases | Seen in "Remove 1,000 components" |
| Script time | Up to 1.4 times as long, for some minutes | About 3.7 ms, and not 2.8 ms. One round, or a group of rounds |
| Cause | The computer lowers the clock of its processor | Not known |

**All libraries are slow.** In one test, the clock of an Apple M2 went from 3.2 to 2.4 GHz. The pages needed the same number of processor cycles, so each round was longer. No other program was busy. The run does not read the speed of the processor, so its report cannot name this cause.

**Only plain JavaScript is slow.** The page waits for 0.8 to 0.9 ms, mostly in `abort()`. The speed of the processor and the processor time of the page stay almost the same. Code that removes the listeners one by one needs the same time, so the benchmark keeps `abort()`. The slow rounds came directly after a round of petite-vue, but plain JavaScript almost always has this place. In a test with 750 rounds, after petite-vue and after other libraries, none was slow.

How often the second kind occurs is different from day to day:

- **On the first day, on battery:** three of five full runs had 5 to 13 slow rounds of 25. In some of these turns, all libraries were slow too. In the run with 13, the median was 23% higher. Another program also disturbed that run.
- **On the next day:** five full runs in sequence had no slow round, and all medians agreed. The first run began on AC power, and the others were on battery.

Such a difference alone does not prove a change in the code. Single slow rounds also occur in other cases and libraries, but they are too few to change a median. Because of them, this benchmark does not show two levels. The benchmark of `signals` does.

## What it does not measure

- **The load of the code.** The clock starts after Chrome ran the script file. The memory of the code at that time does not count.
- **Optimized code.** Each round uses a new page, as a visitor does. A page that repeats its work for a long time can have other results.
- **Paint.** No time includes the work after the layout.
- **DOM memory.** Its number changed by more than 1,000 KB between equal runs.
- **Other browsers and slower devices.**
- **The cleanup of removed rows.** The runner checks this only for counters.
- **Other work that stays after the counters leave.** On the document and the window, the runner finds each listener for the event of the counters. It also finds one that changes nothing on the page. It does not find a timer, an observer or a listener for another event.
- **The focus.** Plain JavaScript loses the focus of a row that moves. Swarupa keeps it.

## Plain JavaScript

`libraries/plain-javascript/` has direct code for each operation. For example, it moves the first row with `list.append(row)`. Most libraries compare two lists instead, because the page gives them only the new list. Plain JavaScript thus does less work in most cases.

Stimulus and Catalyst have no function for lists. Their controllers also change the elements with direct code. They thus do less work than Alpine, Lit, petite-vue and Swarupa when a list changes.

It is not the fastest possible code. To reverse the rows, it uses one call of `append()`, which works in all browsers. Swarupa uses `moveBefore()` where the browser has it, and Chrome runs this faster.

## Add a library

1. Add the package to `dependencies` in `benchmarks/package.json`.
2. Make a folder in `libraries/`. The runner finds it.
3. Write its `index.ts` with the functions of `Library` in [`library.ts`](library.ts). Use the code that the documentation of the library recommends. Link to that documentation.
4. If the library needs other attributes, export its HTML from `html.ts`. Keep the classes `counter`, `row` and `name`, and one `button` and one `output` in each element. An open shadow root can have them, but without a `slot`.
5. If the elements are also different, add the exception to `html.test.ts` and to the table above.
6. Run `pnpm bench enhancers --quick`.
