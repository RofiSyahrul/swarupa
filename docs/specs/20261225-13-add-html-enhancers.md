# The benchmark compares seven ways to add behavior to HTML

**Status:** implemented. **Issue:** #13
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [The benchmark measures HTML enhancers in Chrome](./20261225-12-benchmark-html-enhancers.md) decision 10

The benchmark had only Swarupa and plain JavaScript. It now also has Alpine, Stimulus, petite-vue, Catalyst and Lit, and a table with the size of each one. The user approved decisions 1 to 7 and 9. The user skipped the approval of this spec, so decision 10 and the part about Lit in decision 8 have no approval.

## Decisions

1. **Lit uses its server package `@lit-labs/ssr`, and its elements have a shadow root.** The documentation of Lit does not recommend elements without one. Its server package supports only elements with one. The README says that this package is experimental.
2. **The runner also looks for the rows, buttons and counts in open shadow roots.** This replaces the statement of #12 that a new library needs no change of the runner.
3. **The lists of Alpine and petite-vue start with only the template of a row.** `x-for` and `v-for` always make new rows, and do not use the rows from the server. The counters of both libraries start on the full HTML.
4. **Stimulus and Catalyst change the list with direct DOM code in a controller.** They have no function for lists. The README says that they do less work, because they do not compare two lists.
5. **The size is one bundle of the components of the benchmark with the library code that they use, minified, with gzip.** It is the code that a visitor gets for the same work. Plain JavaScript shows the size of the components without a library.
6. **`pnpm bench enhancers` prints the table of sizes, and writes the sizes to `enhancers.json`.** Nobody types a number, as ADR 0011 requires.
7. **Catalyst and Lit use their documented form without decorators.** The code then runs in Node without a compiler.
8. **Three libraries have more elements in their HTML.** A row of Catalyst and of Lit has an inner custom element, because their behavior works only in one. petite-vue has one `v-scope` element around all counters, because 1,000 separate ones made the removal more than 100 times slower.
9. **A test compares the HTML of each library with the shared HTML, without the added attributes.** Only an exception that the README names can be different.
10. **An error that a library writes to the console stops the run.** petite-vue and Stimulus catch their errors, so the page has no other sign of them.

## Out of scope

- The recorded results, and a text that explains each loss → #14
- The page that shows the results and the sizes → #20
- A check for a listener that stays after the removal, but does not change the page → #69
- The size of the attributes in the HTML → not planned
- The size of the full package of each library → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Each library uses the code that its documentation recommends. A comment links to that page. | Each new `index.ts` and `html.ts` has the links. A person compares the code with each linked page. | Each of the 5 new folders has the links in its `index.ts` or `components.ts`, and in its `html.ts`. The 19 pages answered with the status 200. The code was compared with the documentation in the repos of the libraries. |
| All libraries start from the same HTML where their design permits it. The method text names each exception. | `html.test.ts` compares the HTML of each library, and compares its exceptions with the table in the README. | `html.test.ts`: "the HTML of <library> is the shared HTML, without its attributes and shadow roots" passes for all 7. "The method names each library with different HTML" passes. One more `<p>` in a row of Lit made the test fail. |
| A table has the size of each library, measured in the same way. | `pnpm bench enhancers --quick` prints the size of all seven, and the JSON has the same numbers. | The table and the field `sizes` have, in bytes: plain JavaScript 490, Swarupa 2,950, Catalyst 3,692, petite-vue 7,134, Lit 8,837, Stimulus 11,200, Alpine 18,963. |
| All libraries pass the end check of each case. | A full run of `pnpm bench enhancers` ends without an error. `enhancers.test.ts` proves that the check still finds defects, also in a shadow root. | A full run after the merge of #50, with Chrome 159 on an Apple M2, ended with "All libraries passed the check of each case". It had 12 cases, 7 libraries and 25 rounds, and no number was impossible. `enhancers.test.ts`: the libraries `shadow` and `logging` fail. With a defect in the Stimulus folder, the command named "Remove every tenth row" and the item. This issue did not keep the results. |
