> **Superseded in part by [#13](./20261225-13-add-html-enhancers.md) (decision 10) and [#69](./20261225-69-find-listener-that-stays.md) (decision 8).** #13: the runner also reads open shadow roots, so a new library can need a change of the runner. #69: the runner counts the listeners, and does not compare the text of a removed counter.

# The benchmark measures HTML enhancers in Chrome

**Status:** implemented. **Issue:** #12
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)

No common benchmark measures libraries that add behavior to HTML from the server. This one measures Swarupa against plain JavaScript in Chrome. #13 can add the other HTML enhancers without a change of the runner.

## Decisions

1. **Each case has two times: the script, and the script with style and layout.** The script time is the main number, because layout hides the differences. No time includes paint.
2. **Each round opens a new page, and the libraries take turns.** A visitor also runs code that the browser did not optimize yet.
3. **There are 12 cases, on two pages: 1,000 counters and a list of 1,000 rows.** "Design" has the list. The command reports a loss as a normal result.
4. **Plain JavaScript uses direct code for each operation, such as `list.append(firstRow)`.** A person writes this without a library, so it is a realistic lower limit.
5. **Memory is the growth of the JavaScript memory after garbage collection.** The number for the DOM memory changed by more than 1,000 KB between equal runs, so the results do not have it.
6. **The benchmark uses the installed Chrome, without a window.** The Chromium of Playwright was more than two times slower in one case. The results have the version of Chrome.
7. **The runner compares the page with one expected result for all libraries, immediately after the time stops.** A library that is not finished thus fails.
8. **A removed counter must not react to an event of the document.** This finds a missing cleanup.
9. **A failed check or an error in the page stops the command, and it writes no file.** The error names the library and the case.
10. **The runner finds each folder in `benchmarks/enhancers/libraries/`.** A library from npm also needs its line in `benchmarks/package.json`. A folder can have its own HTML.
11. **The benchmark bundles and minifies each library for production.** Visitors get such code.
12. **The test page is cross-origin isolated.** The clock of Chrome then has steps of 5 µs, not 100 µs.
13. **`pnpm bench` runs both benchmarks, and `pnpm bench signals` or `pnpm bench enhancers` runs one.** `--quick` and `--record` work for both, as in [#11](./20261225-11-compare-signal-engines.md).
14. **The method is in `benchmarks/enhancers/README.md`.** #20 can use this text for the site.

## Design

The cases are:

- **Counters:** start 1,000 components; update one value, 100 times in sequence; update 1,000 values with one event; remove 1,000 components; memory of 1,000 components.
- **Rows:** start a list of 1,000 rows; update every tenth row; add 1,000 rows; remove every tenth row; reverse all rows; move the first row to the end; memory of 1,000 rows.

Each library folder exports the same functions: one to start each page, and one for each operation. The median, the data of the computer and the check of `--record` move to `benchmarks/shared/`. The file is `enhancers.json`, in the same folders as `signals.json`. It has the time of each round.

## Out of scope

- The other HTML enhancers, and the table of sizes → #13
- The recorded results, and a text that explains each loss → #14
- The page that shows the results → #20
- The gaps in the `/benchmark` skill → #46
- Paint, DOM memory and other browsers → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The cases are: start many components on ready HTML, update one and many values, add, remove and sort rows, remove the components, and memory use. | A full run writes the 12 cases, with numbers for both libraries. | A full run in Chrome 159 on an Apple M2 wrote 12 cases with 25 rounds for both libraries, and no number was impossible. Swarupa was slower or used more memory in 11 cases. The largest loss was "Move the first row to the end", 29 times slower. It won "Reverse 1,000 rows", because Chrome runs `moveBefore()` faster than `append()`. `--record` wrote the file with the commit of `HEAD`. This issue did not keep it. |
| Each case checks the page at its end. | Tests with defective libraries: no work, late work and a missing cleanup each give an error with the library and the case. | `benchmarks/e2e/enhancers.test.ts`: the libraries `asleep`, `idle`, `late`, `leaking` and `noisy` fail with the library and the case. Each case finds at least one of them. With a defect in the Swarupa folder, the command named "Remove every tenth row" and the item, and wrote no file. |
| The method is in a text: what a case measures, and what it does not. | The README has each case, and names paint, DOM memory and optimized code as not measured. A test compares its case names with the code. | [The README](../../benchmarks/enhancers/README.md) has the section "What it does not measure". `readme.test.ts`: "the method describes each case". |
| A new library needs one folder and no change of the runner. | A test gives the runner a folder with one more library, and the runner measures it. | `enhancers.test.ts`: "a new library needs only its folder, which can have its own HTML". By hand: a third folder in `libraries/` was a third column in the table, without another change. |
| CI runs a short version, and does not judge the times. | `pnpm bench --quick` is green on the pull request with both benchmarks. No code compares a time with a limit. | [Green](https://github.com/RofiSyahrul/swarupa/actions/runs/51700569423) with Chrome 159: "All engines calculated the same results", and "All libraries passed the check of each case". The step needed 28 seconds. The code only calculates the medians and prints them. |
